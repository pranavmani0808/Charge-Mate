-- Admin portal: the user list and weekly counts. Both return nothing to anyone but an admin.
-- Run after 20270103000000_three_portals.sql. Safe to run twice.

-- Phone numbers are left out on purpose: they are for the station a driver is visiting
create or replace function public.admin_users()
returns table (email text, joined timestamptz, last_sign_in timestamptz, car text, range_km integer,
  is_owner boolean, is_admin boolean, bookings bigint)
language sql stable security definer set search_path = '' as $$
  select u.email::text, u.created_at, u.last_sign_in_at, p.car, p.range_km,
    exists (select 1 from public.station_claims c where c.user_id = u.id and c.status = 'approved'),
    exists (select 1 from public.app_admins a where a.email = lower(u.email)),
    (select count(*) from public.charge_requests r where r.user_id = u.id and not r.added_by_station)
  from auth.users u
  left join public.driver_profiles p on p.user_id = u.id
  where (select public.is_admin()) and u.email_confirmed_at is not null
  order by u.created_at desc
  limit 500;
$$;

-- The last 8 weeks, Monday to Sunday, India time
create or replace function public.admin_weekly()
returns table (week date, accounts bigint, bookings bigint, owner_requests bigint, charge_reports bigint)
language sql stable security definer set search_path = '' as $$
  with weeks as (
    select (date_trunc('week', now() at time zone 'Asia/Kolkata') - make_interval(weeks => n))::date as week
    from generate_series(0, 7) n
  ), events as (
    select 'account' as kind, created_at as at from auth.users where email_confirmed_at is not null
    union all select 'booking', created_at from public.charge_requests
    union all select 'owner', created_at from public.station_claims
    union all select 'charge', created_at from public.rider_checkins
      where status in ('worked_great', 'slow_charging')
  )
  select w.week,
    count(*) filter (where e.kind = 'account'),
    count(*) filter (where e.kind = 'booking'),
    count(*) filter (where e.kind = 'owner'),
    count(*) filter (where e.kind = 'charge')
  from weeks w
  left join events e on date_trunc('week', e.at at time zone 'Asia/Kolkata')::date = w.week
  where (select public.is_admin())
  group by w.week
  order by w.week desc;
$$;

revoke execute on function public.admin_users(), public.admin_weekly() from public, anon, authenticated;
grant execute on function public.admin_users(), public.admin_weekly() to authenticated;
