-- Station owner and driver accounts.
-- Sign-in is Supabase Auth (email). Everything here is locked down with row level security:
-- a person sees only their own rows, and an owner only the stations approved for them.

-- People who approve station owners. Add one by hand:
--   insert into public.app_admins (email) values ('you@example.com');
create table if not exists public.app_admins (
  email text primary key check (email = lower(email))
);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.app_admins a
    join auth.users u on lower(u.email) = a.email
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;

-- 1. Who runs which station ---------------------------------------------------

create table if not exists public.station_claims (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  station_id text not null check (char_length(station_id) between 1 and 80),
  station_name text not null check (char_length(station_name) between 1 and 200),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_name text not null check (char_length(contact_name) between 1 and 80),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{7,20}$'),
  proof text not null check (char_length(proof) between 5 and 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_at timestamptz,
  unique (station_id, user_id)
);
create index if not exists station_claims_user_idx on public.station_claims (user_id);

create or replace function public.owns_station(station text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.station_claims c
    where c.station_id = station and c.user_id = (select auth.uid()) and c.status = 'approved'
  );
$$;

alter table public.station_claims enable row level security;
revoke all on public.station_claims from anon, authenticated;
grant select, delete on public.station_claims to authenticated;
-- No status here: only an admin decides, through decide_claim()
grant insert (station_id, station_name, contact_name, phone, proof)
  on public.station_claims to authenticated;

drop policy if exists "See your own claims, or all as admin" on public.station_claims;
create policy "See your own claims, or all as admin" on public.station_claims
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "Claim a station for yourself" on public.station_claims;
create policy "Claim a station for yourself" on public.station_claims
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Withdraw your own claim" on public.station_claims;
create policy "Withdraw your own claim" on public.station_claims
  for delete to authenticated using (user_id = (select auth.uid()));

-- 2. What the station's own staff say, shown to every driver ---------------------

create table if not exists public.station_live (
  station_id text primary key,
  state text check (state in ('working', 'busy', 'down')), -- null until staff say something
  note text not null default '' check (char_length(note) <= 140),
  state_at timestamptz,
  phone text check (phone ~ '^\+?[0-9 ()-]{7,20}$') -- public, only if the owner adds it
);
alter table public.station_live enable row level security;
revoke all on public.station_live from anon, authenticated;
grant select on public.station_live to anon, authenticated;
drop policy if exists "Anyone can read station status" on public.station_live;
create policy "Anyone can read station status" on public.station_live
  for select to anon, authenticated using (true);

-- A station is live exactly while it has an approved owner
create or replace function public.sync_station_live()
returns trigger language plpgsql security definer set search_path = '' as $$
declare station text := coalesce(new.station_id, old.station_id);
begin
  if exists (select 1 from public.station_claims where station_id = station and status = 'approved') then
    insert into public.station_live (station_id) values (station) on conflict do nothing;
  else
    delete from public.station_live where station_id = station;
  end if;
  return null;
end $$;
drop trigger if exists sync_station_live on public.station_claims;
create trigger sync_station_live after insert or update or delete on public.station_claims
  for each row execute function public.sync_station_live();

create or replace function public.decide_claim(claim uuid, approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  update public.station_claims
    set status = case when approve then 'approved' else 'rejected' end, decided_at = now()
    where id = claim;
  if not found then raise exception 'Claim not found'; end if;
end $$;

create or replace function public.set_station_state(station text, new_state text, new_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.owns_station(station) then raise exception 'Not allowed' using errcode = '42501'; end if;
  if new_state is null then raise exception 'Choose a status'; end if;
  update public.station_live
    set state = new_state, note = coalesce(trim(new_note), ''), state_at = now()
    where station_id = station;
end $$;

create or replace function public.set_station_phone(station text, new_phone text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.owns_station(station) then raise exception 'Not allowed' using errcode = '42501'; end if;
  update public.station_live set phone = nullif(trim(new_phone), '') where station_id = station;
end $$;

-- 3. Driver: saved trips ---------------------------------------------------------

create table if not exists public.saved_trips (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  search jsonb not null check (jsonb_typeof(search) = 'object' and pg_column_size(search) <= 1000),
  distance_km integer not null check (distance_km between 0 and 10000),
  station_ids text[] not null default '{}'
    check (cardinality(station_ids) <= 40 and char_length(array_to_string(station_ids, '')) <= 3200)
);
create index if not exists saved_trips_user_idx on public.saved_trips (user_id, created_at desc);
create index if not exists saved_trips_stations_idx on public.saved_trips using gin (station_ids);
alter table public.saved_trips enable row level security;
revoke all on public.saved_trips from anon, authenticated;
grant select, delete on public.saved_trips to authenticated;
grant insert (search, distance_km, station_ids) on public.saved_trips to authenticated;
drop policy if exists "Your own trips" on public.saved_trips;
create policy "Your own trips" on public.saved_trips for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 4. Driver asks a station "I am coming, will it work?" ----------------------------
-- A question and an answer. It holds no slot.

create table if not exists public.charge_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  station_id text not null check (char_length(station_id) between 1 and 80),
  station_name text not null check (char_length(station_name) between 1 and 200),
  driver_name text not null check (char_length(driver_name) between 1 and 40),
  car text not null default '' check (char_length(car) <= 60),
  connector text not null default '' check (char_length(connector) <= 30),
  arrive_at timestamptz not null,
  phone text check (phone ~ '^\+?[0-9 ()-]{7,20}$'),
  status text not null default 'waiting'
    check (status in ('waiting', 'ready', 'busy', 'down', 'cancelled')),
  reply_note text not null default '' check (char_length(reply_note) <= 140),
  replied_at timestamptz
);
create index if not exists charge_requests_user_idx on public.charge_requests (user_id, arrive_at desc);
create index if not exists charge_requests_station_idx on public.charge_requests (station_id, arrive_at desc);
alter table public.charge_requests enable row level security;
revoke all on public.charge_requests from anon, authenticated;
grant select on public.charge_requests to authenticated;
grant insert (station_id, station_name, driver_name, car, connector, arrive_at, phone)
  on public.charge_requests to authenticated;

drop policy if exists "Driver sees own, station sees recent" on public.charge_requests;
create policy "Driver sees own, station sees recent" on public.charge_requests
  for select to authenticated using (
    user_id = (select auth.uid())
    -- The station loses sight of the driver's name and phone a day after the visit
    or (arrive_at > now() - interval '1 day' and public.owns_station(station_id))
  );
drop policy if exists "Ask a station that has staff here" on public.charge_requests;
create policy "Ask a station that has staff here" on public.charge_requests
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and arrive_at between now() - interval '10 minutes' and now() + interval '7 days'
    and exists (select 1 from public.station_live l where l.station_id = charge_requests.station_id)
  );

create or replace function public.cancel_charge_request(request uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.charge_requests set status = 'cancelled'
    where id = request and user_id = (select auth.uid());
  if not found then raise exception 'Not allowed' using errcode = '42501'; end if;
end $$;

create or replace function public.reply_charge_request(request uuid, answer text, answer_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if answer is null or answer not in ('ready', 'busy', 'down') then raise exception 'Choose an answer'; end if;
  update public.charge_requests
    set status = answer, reply_note = coalesce(trim(answer_note), ''), replied_at = now()
    where id = request and status <> 'cancelled' and arrive_at > now() - interval '1 day'
      and public.owns_station(station_id);
  if not found then raise exception 'Not allowed' using errcode = '42501'; end if;
end $$;

-- 5. Limits, so one person cannot flood a station or the admin ------------------------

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
      where user_id = uid and created_at > now() - interval '1 hour';
    if n >= 6 then raise exception 'You have asked 6 times in an hour. Try again later.'; end if;
  end if;
  return new;
end $$;
drop trigger if exists limit_rows on public.station_claims;
create trigger limit_rows before insert on public.station_claims
  for each row execute function public.limit_account_rows();
drop trigger if exists limit_rows on public.saved_trips;
create trigger limit_rows before insert on public.saved_trips
  for each row execute function public.limit_account_rows();
drop trigger if exists limit_rows on public.charge_requests;
create trigger limit_rows before insert on public.charge_requests
  for each row execute function public.limit_account_rows();

-- 6. How many drivers a station gets, counted without knowing who ----------------------
-- visitor is a random id kept in the browser; one browser counts once a day per station.

create table if not exists public.station_interest (
  station_id text not null check (char_length(station_id) between 1 and 80),
  kind text not null check (kind in ('directions', 'want')),
  visitor uuid not null,
  day date not null default current_date,
  primary key (station_id, kind, visitor, day)
);
alter table public.station_interest enable row level security;
revoke all on public.station_interest from anon, authenticated;

create or replace function public.log_interest(station text, what text, who uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  -- Anyone can call this, so cap what one station can collect in a day
  if (select count(*) from public.station_interest where station_id = station and day = current_date) >= 300 then
    return;
  end if;
  insert into public.station_interest (station_id, kind, visitor) values (station, what, who)
    on conflict do nothing;
end $$;

create or replace function public.station_numbers()
returns table (station_id text, directions bigint, wants bigint, trips bigint, requests bigint)
language sql stable security definer set search_path = '' as $$
  -- Last 30 days. Owners get their own stations; an admin gets every station with any interest.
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
      from public.charge_requests r where r.created_at > now() - interval '30 days' group by 1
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

-- 7. Leaving -------------------------------------------------------------------------

create or replace function public.delete_my_account()
returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

-- Supabase lets everyone run new functions unless told otherwise
revoke execute on function
  public.is_admin(), public.owns_station(text), public.sync_station_live(), public.decide_claim(uuid, boolean),
  public.set_station_state(text, text, text), public.set_station_phone(text, text),
  public.cancel_charge_request(uuid), public.reply_charge_request(uuid, text, text),
  public.limit_account_rows(), public.log_interest(text, text, uuid), public.station_numbers(),
  public.delete_my_account()
  from public, anon, authenticated;
grant execute on function
  public.is_admin(), public.owns_station(text), public.decide_claim(uuid, boolean),
  public.set_station_state(text, text, text), public.set_station_phone(text, text),
  public.cancel_charge_request(uuid), public.reply_charge_request(uuid, text, text),
  public.station_numbers(), public.delete_my_account()
  to authenticated;
grant execute on function public.log_interest(text, text, uuid) to anon, authenticated;
