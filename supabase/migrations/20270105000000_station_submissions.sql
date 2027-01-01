-- Owners send their own station with photos; drivers see it only after an admin approves it.
-- Admins can also add station owners and delete accounts.
-- Run after 20270104000000_admin_dashboard.sql. Safe to run twice.

-- 1. Photos --------------------------------------------------------------------
-- Public bucket with random file names: anyone holding the exact link can open a photo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('station-photos', 'station-photos', true, 2097152, array['image/jpeg'])
  on conflict (id) do update set public = excluded.public,
    file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.my_photo_count()
returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from storage.objects
  where bucket_id = 'station-photos' and name like (select auth.uid())::text || '/%';
$$;

drop policy if exists "Upload station photos to your own folder" on storage.objects;
create policy "Upload station photos to your own folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'station-photos'
    and name like (select auth.uid())::text || '/%'
    and public.my_photo_count() < 30
  );
drop policy if exists "See your own station photos, or all as admin" on storage.objects;
create policy "See your own station photos, or all as admin" on storage.objects
  for select to authenticated using (
    bucket_id = 'station-photos' and (name like (select auth.uid())::text || '/%' or public.is_admin())
  );
drop policy if exists "Remove your own station photos, or any as admin" on storage.objects;
create policy "Remove your own station photos, or any as admin" on storage.objects
  for delete to authenticated using (
    bucket_id = 'station-photos' and (name like (select auth.uid())::text || '/%' or public.is_admin())
  );

-- 2. Stations sent in by their owners ------------------------------------------

create table if not exists public.station_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  station_name text not null check (char_length(btrim(station_name)) between 3 and 120),
  address text not null check (char_length(btrim(address)) between 5 and 300),
  town text not null check (char_length(btrim(town)) between 2 and 60),
  lat double precision not null check (lat between 6 and 37.5),
  lng double precision not null check (lng between 68 and 97.5),
  connectors jsonb not null,
  price_per_kwh numeric(5, 2) check (price_per_kwh between 1 and 100),
  contact_name text not null check (char_length(btrim(contact_name)) between 1 and 80),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{7,20}$'),
  photos text[] not null check (cardinality(photos) between 1 and 3),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text not null default '' check (char_length(admin_note) <= 200),
  decided_at timestamptz
);
create index if not exists station_submissions_user_idx on public.station_submissions (user_id);

create or replace function public.check_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); c jsonb; p text;
begin
  perform pg_advisory_xact_lock(hashtextextended('station_submissions' || uid::text, 0));
  if (select count(*) from public.station_submissions where user_id = uid and status = 'pending') >= 3 then
    raise exception 'You have 3 stations waiting for approval. Wait for an answer first.';
  end if;
  if (select count(*) from public.station_submissions where user_id = uid) >= 10 then
    raise exception 'You can send up to 10 stations. Contact us for more.';
  end if;

  if jsonb_typeof(new.connectors) <> 'array' or jsonb_array_length(new.connectors) not between 1 and 8 then
    raise exception 'Add between 1 and 8 charger types';
  end if;
  for c in select * from jsonb_array_elements(new.connectors) loop
    if jsonb_typeof(c) <> 'object'
      or (select count(*) from jsonb_object_keys(c)) <> 3
      or coalesce(c ->> 'type', '') not in ('CCS2', 'Type 2', 'CHAdeMO', 'Bharat DC-001')
      or jsonb_typeof(c -> 'kw') is distinct from 'number'
      or jsonb_typeof(c -> 'count') is distinct from 'number'
    then
      raise exception 'Check the charger type, power and number';
    end if;
    if (c ->> 'kw')::numeric not between 1 and 500
      or (c ->> 'count')::numeric not between 1 and 20
      or (c ->> 'count')::numeric <> trunc((c ->> 'count')::numeric)
    then
      raise exception 'Power is 1 to 500 kW and each type has 1 to 20 guns';
    end if;
  end loop;

  foreach p in array new.photos loop
    if p is null or p !~ ('^' || uid::text || '/[0-9a-f-]{36}\.jpg$')
      or not exists (select 1 from storage.objects o where o.bucket_id = 'station-photos' and o.name = p)
    then
      raise exception 'Upload the photos again';
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists check_submission on public.station_submissions;
create trigger check_submission before insert on public.station_submissions
  for each row execute function public.check_submission();

alter table public.station_submissions enable row level security;
revoke all on public.station_submissions from anon, authenticated;
grant select, delete on public.station_submissions to authenticated;
-- No status here: only an admin decides, through decide_submission()
grant insert (station_name, address, town, lat, lng, connectors, price_per_kwh, contact_name, phone, photos)
  on public.station_submissions to authenticated;

drop policy if exists "See your own stations, or all as admin" on public.station_submissions;
create policy "See your own stations, or all as admin" on public.station_submissions
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "Send your own station" on public.station_submissions;
create policy "Send your own station" on public.station_submissions
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Withdraw your own station" on public.station_submissions;
create policy "Withdraw your own station" on public.station_submissions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Approving puts the station on the driver site and makes the sender its owner.
-- Rejecting an approved one takes it off again.
create or replace function public.decide_submission(submission uuid, approve boolean, note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare s public.station_submissions;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  update public.station_submissions
    set status = case when approve then 'approved' else 'rejected' end,
      admin_note = coalesce(left(btrim(note), 200), ''), decided_at = now()
    where id = submission
    returning * into s;
  if not found then raise exception 'Station not found'; end if;

  if approve then
    insert into public.station_claims
      (station_id, station_name, user_id, contact_name, phone, proof, status, decided_at)
      values ('cm-' || s.id, s.station_name, s.user_id, s.contact_name, s.phone,
        'Sent their own station', 'approved', now())
      on conflict (station_id, user_id) do update set status = 'approved', decided_at = now();
    update public.station_live
      set price_per_kwh = coalesce(price_per_kwh, s.price_per_kwh)
      where station_id = 'cm-' || s.id;
  else
    update public.station_claims set status = 'rejected', decided_at = now()
      where station_id = 'cm-' || s.id;
  end if;
end $$;

-- What drivers see: no owner, no phone, and only while the sender still runs the station
create or replace function public.public_stations()
returns table (station_id text, station_name text, address text, town text, lat double precision,
  lng double precision, connectors jsonb, price_per_kwh numeric, photos text[])
language sql stable security definer set search_path = '' as $$
  select 'cm-' || s.id, s.station_name, s.address, s.town, s.lat, s.lng, s.connectors,
    s.price_per_kwh, s.photos
  from public.station_submissions s
  where s.status = 'approved' and exists (
    select 1 from public.station_claims c
    where c.station_id = 'cm-' || s.id and c.user_id = s.user_id and c.status = 'approved'
  )
  order by s.decided_at desc
  limit 500;
$$;

-- 3. Admin: add a station owner, delete an account -----------------------------

-- The person must already have an account; the admin portal sends a sign-in email first
create or replace function public.admin_add_owner(
  owner_email text, station text, station_title text, contact text, contact_phone text
)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(btrim(owner_email));
  if uid is null then raise exception 'No account with that email yet'; end if;
  insert into public.station_claims
    (station_id, station_name, user_id, contact_name, phone, proof, status, decided_at)
    values (station, station_title, uid, btrim(contact), btrim(contact_phone),
      'Added by the admin', 'approved', now())
    on conflict (station_id, user_id) do update set status = 'approved', decided_at = now();
end $$;

-- For good. An admin account cannot be deleted here, your own included.
create or replace function public.admin_delete_user(target uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  if target = (select auth.uid()) or exists (
    select 1 from auth.users u join public.app_admins a on a.email = lower(u.email) where u.id = target
  ) then
    raise exception 'Admin accounts cannot be deleted';
  end if;
  delete from auth.users where id = target;
  if not found then raise exception 'Account not found'; end if;
end $$;

-- The list now carries the id, and people who were invited but have not opened the email
drop function if exists public.admin_users();
create function public.admin_users()
returns table (id uuid, email text, joined timestamptz, last_sign_in timestamptz, confirmed boolean,
  car text, range_km integer, is_owner boolean, is_admin boolean, bookings bigint)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text, u.created_at, u.last_sign_in_at, u.email_confirmed_at is not null,
    p.car, p.range_km,
    exists (select 1 from public.station_claims c where c.user_id = u.id and c.status = 'approved'),
    exists (select 1 from public.app_admins a where a.email = lower(u.email)),
    (select count(*) from public.charge_requests r where r.user_id = u.id and not r.added_by_station)
  from auth.users u
  left join public.driver_profiles p on p.user_id = u.id
  where (select public.is_admin())
  order by u.created_at desc
  limit 500;
$$;

revoke execute on function
  public.my_photo_count(), public.check_submission(), public.decide_submission(uuid, boolean, text),
  public.public_stations(), public.admin_add_owner(text, text, text, text, text),
  public.admin_delete_user(uuid), public.admin_users()
  from public, anon, authenticated;
grant execute on function
  public.my_photo_count(), public.decide_submission(uuid, boolean, text),
  public.admin_add_owner(text, text, text, text, text), public.admin_delete_user(uuid),
  public.admin_users()
  to authenticated;
grant execute on function public.public_stations() to anon, authenticated;
