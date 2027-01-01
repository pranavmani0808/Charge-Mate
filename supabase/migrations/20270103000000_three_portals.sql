-- Owner: power, price and bookings they take themselves. Admin: counts and a read-only booking list.
-- Run after 20270102000000_driver_details_and_limits.sql. Safe to run twice.

-- 1. What the station's staff say it offers -------------------------------------

alter table public.station_live add column if not exists max_kw integer check (max_kw between 1 and 500);
alter table public.station_live
  add column if not exists price_per_kwh numeric(5, 2) check (price_per_kwh between 1 and 100);

create or replace function public.set_station_offer(station text, new_kw integer, new_price numeric)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.owns_station(station) then raise exception 'Not allowed' using errcode = '42501'; end if;
  update public.station_live set max_kw = new_kw, price_per_kwh = new_price where station_id = station;
end $$;

-- 2. Bookings the station takes by phone or at the gate --------------------------
-- No driver can set this column: it is not in their insert grant.

alter table public.charge_requests add column if not exists added_by_station boolean not null default false;

-- The admin looks at bookings but does not make them
drop policy if exists "Ask a station that has staff here" on public.charge_requests;
create policy "Ask a station that has staff here" on public.charge_requests
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and not public.is_admin()
    and arrive_at between now() - interval '10 minutes' and now() + interval '7 days'
    and exists (select 1 from public.station_live l where l.station_id = charge_requests.station_id)
  );

create or replace function public.add_station_booking(
  station text, station_title text, arrives timestamptz, vehicle text default '', contact text default null
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.owns_station(station) then raise exception 'Not allowed' using errcode = '42501'; end if;
  if arrives is null or arrives not between now() - interval '10 minutes' and now() + interval '7 days' then
    raise exception 'Choose a time in the next 7 days';
  end if;
  insert into public.charge_requests
    (station_id, station_name, car, arrive_at, phone, status, replied_at, added_by_station)
    values (station, station_title, coalesce(trim(vehicle), ''), arrives,
      nullif(trim(contact), ''), 'ready', now(), true);
end $$;

-- Its staff can also remove a booking the station added
create or replace function public.cancel_charge_request(request uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.charge_requests set status = 'cancelled'
    where id = request
      and (user_id = (select auth.uid()) or (added_by_station and public.owns_station(station_id)));
  if not found then raise exception 'Not allowed' using errcode = '42501'; end if;
end $$;

create or replace function public.limit_account_rows()
returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); n integer;
begin
  -- One at a time per person, so parallel inserts cannot slip past the count
  perform pg_advisory_xact_lock(hashtextextended(tg_table_name || uid::text, 0));
  if tg_table_name = 'station_claims' then
    select count(*) into n from public.station_claims where user_id = uid;
    if n >= 20 then raise exception 'You can claim up to 20 stations. Contact us for more.'; end if;
  elsif tg_table_name = 'saved_trips' then
    select count(*) into n from public.saved_trips where user_id = uid;
    if n >= 50 then raise exception 'You can save up to 50 trips. Delete one first.'; end if;
  else
    select count(*) into n from public.charge_requests
      where user_id = uid and added_by_station = new.added_by_station
        and created_at > now() - interval '1 hour';
    if not new.added_by_station and n >= 6 then
      raise exception 'You have asked 6 times in an hour. Try again later.';
    elsif n >= 40 then
      raise exception 'You have added 40 bookings in an hour. Try again later.';
    end if;
  end if;
  return new;
end $$;

-- "Told you they are coming" counts drivers, not the station's own entries
create or replace function public.station_numbers()
returns table (station_id text, directions bigint, wants bigint, trips bigint, requests bigint)
language sql stable security definer set search_path = '' as $$
  with counted as (
    select i.station_id,
      count(*) filter (where i.kind = 'directions') as directions,
      count(*) filter (where i.kind = 'want') as wants, 0::bigint as trips, 0::bigint as requests
      from public.station_interest i where i.day > current_date - 30 group by 1
    union all
    select s, 0, 0, count(distinct t.user_id), 0
      from public.saved_trips t, unnest(t.station_ids) s
      where t.created_at > now() - interval '30 days' group by 1
    union all
    select r.station_id, 0, 0, 0, count(*)
      from public.charge_requests r
      where r.created_at > now() - interval '30 days' and not r.added_by_station group by 1
  )
  select c.station_id, sum(c.directions)::bigint, sum(c.wants)::bigint, sum(c.trips)::bigint, sum(c.requests)::bigint
  from counted c
  where (select public.is_admin()) or c.station_id in (
    select o.station_id from public.station_claims o
    where o.user_id = (select auth.uid()) and o.status = 'approved'
  )
  group by 1
  order by sum(c.directions + c.wants + c.trips + c.requests) desc
  limit 200;
$$;

-- 3. Admin overview ---------------------------------------------------------------

create or replace function public.admin_counts()
returns table (accounts bigint, drivers bigint, owners bigint)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from auth.users where email_confirmed_at is not null),
    (select count(*) from public.driver_profiles),
    (select count(distinct c.user_id) from public.station_claims c where c.status = 'approved')
  where (select public.is_admin());
$$;

-- Deliberately leaves out phone numbers and who the driver is
create or replace function public.admin_bookings()
returns table (id uuid, station_id text, station_name text, arrive_at timestamptz, car text,
  status text, added_by_station boolean)
language sql stable security definer set search_path = '' as $$
  select r.id, r.station_id, r.station_name, r.arrive_at, r.car, r.status, r.added_by_station
  from public.charge_requests r
  where (select public.is_admin())
  order by r.arrive_at desc
  limit 200;
$$;

revoke execute on function
  public.set_station_offer(text, integer, numeric),
  public.add_station_booking(text, text, timestamptz, text, text),
  public.admin_counts(), public.admin_bookings()
  from public, anon, authenticated;
grant execute on function
  public.set_station_offer(text, integer, numeric),
  public.add_station_booking(text, text, timestamptz, text, text),
  public.admin_counts(), public.admin_bookings()
  to authenticated;
