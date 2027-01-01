-- The driver account keeps only: email (sign-in), phone, car model and range.
-- Also closes gaps found in the January 2027 security review. Safe to run twice.

-- 1. Driver details ------------------------------------------------------------

create table if not exists public.driver_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  phone text not null check (phone ~ '^\+?[0-9 ()-]{7,20}$'),
  car text not null check (char_length(car) between 1 and 60),
  range_km integer not null check (range_km between 50 and 1000)
);
alter table public.driver_profiles enable row level security;
revoke all on public.driver_profiles from anon, authenticated;
grant select, delete on public.driver_profiles to authenticated;
grant insert (phone, car, range_km), update (phone, car, range_km)
  on public.driver_profiles to authenticated;
drop policy if exists "Your own details" on public.driver_profiles;
create policy "Your own details" on public.driver_profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 2. Drivers no longer give a name when they tell a station they are coming -----

alter table public.charge_requests drop constraint if exists charge_requests_driver_name_check;
alter table public.charge_requests alter column driver_name set default '';
alter table public.charge_requests add constraint charge_requests_driver_name_check
  check (char_length(driver_name) <= 40);

-- A driver's old phone numbers are wiped the next time they ask a station
create or replace function public.forget_old_phones()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.charge_requests set phone = null
    where user_id = new.user_id and phone is not null and arrive_at < now() - interval '7 days';
  return null;
end $$;
drop trigger if exists forget_old_phones on public.charge_requests;
create trigger forget_old_phones after insert on public.charge_requests
  for each row execute function public.forget_old_phones();

-- 3. Flood limits on the two things anyone can write without signing in ---------

create or replace function public.limit_partner_enquiries()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('partner_enquiries', 0));
  if (select count(*) from public.partner_enquiries
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.partner_enquiries
        where created_at > now() - interval '1 day') >= 200 then
    raise exception 'Too many enquiries for now, try again later';
  end if;
  return new;
end $$;
drop trigger if exists limit_partner_enquiries on public.partner_enquiries;
create trigger limit_partner_enquiries before insert on public.partner_enquiries
  for each row execute function public.limit_partner_enquiries();

-- The per-station cap alone let made-up station ids fill the table
create index if not exists station_interest_day_idx on public.station_interest (day);
create or replace function public.log_interest(station text, what text, who uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.station_interest where station_id = station and day = current_date) >= 300
    or (select count(*) from public.station_interest where day = current_date) >= 20000 then
    return;
  end if;
  insert into public.station_interest (station_id, kind, visitor) values (station, what, who)
    on conflict do nothing;
end $$;

revoke execute on function public.forget_old_phones(), public.limit_partner_enquiries()
  from public, anon, authenticated;
