-- Rider check-ins and problem reports shared between ChargeMate users.
-- Anyone can read and add. Nobody can edit or delete, and the server sets the time.
create table if not exists public.rider_checkins (
  id uuid primary key,
  created_at timestamptz not null default now(),
  station_id text not null check (char_length(station_id) between 1 and 80),
  status text not null
    check (status in ('worked_great', 'slow_charging', 'busy_queue', 'offline',
                      'no_access', 'payment_failed', 'wrong_info')),
  rating smallint check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  author text not null default '' check (char_length(author) <= 40),
  ev_model text not null default '' check (char_length(ev_model) <= 60),
  highlights text[] not null default '{}'
    check (cardinality(highlights) <= 6 and char_length(array_to_string(highlights, '')) <= 180)
);

create index if not exists rider_checkins_station_idx
  on public.rider_checkins (station_id, created_at desc);
create index if not exists rider_checkins_created_idx
  on public.rider_checkins (created_at desc);

alter table public.rider_checkins enable row level security;

revoke all on public.rider_checkins from anon, authenticated;
grant select on public.rider_checkins to anon, authenticated;
grant insert (id, station_id, status, rating, comment, author, ev_model, highlights)
  on public.rider_checkins to anon, authenticated;

drop policy if exists "Anyone can read check-ins" on public.rider_checkins;
create policy "Anyone can read check-ins"
  on public.rider_checkins for select to anon, authenticated using (true);

drop policy if exists "Anyone can add a check-in" on public.rider_checkins;
create policy "Anyone can add a check-in"
  on public.rider_checkins for insert to anon, authenticated with check (true);

-- Simple flood guard: a real charger does not get more than 20 check-ins in an hour.
create or replace function public.limit_rider_checkins()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.rider_checkins
      where station_id = new.station_id and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many check-ins for this station, try again later';
  end if;
  return new;
end $$;

drop trigger if exists limit_rider_checkins on public.rider_checkins;
create trigger limit_rider_checkins before insert on public.rider_checkins
  for each row execute function public.limit_rider_checkins();
