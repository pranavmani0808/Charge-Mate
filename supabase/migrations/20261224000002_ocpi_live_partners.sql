-- Lets the OCPI service run against real partners on PostgreSQL. Run after 20261201000001_ocpi_schema.sql.

-- 1. The service writes these as plain text, which PostgreSQL refuses to store in a jsonb column.
alter table public.provider_credentials alter column endpoints_json drop default;
alter table public.provider_credentials alter column endpoints_json type text using endpoints_json::text;
alter table public.provider_credentials alter column endpoints_json set default '{}';
alter table public.charging_stations alter column opening_times_json type text using opening_times_json::text;
alter table public.station_tariffs alter column tariff_json type text using tariff_json::text;
alter table public.charging_cdrs alter column cdr_json drop default;
alter table public.charging_cdrs alter column cdr_json type text using cdr_json::text;
alter table public.charging_cdrs alter column cdr_json set default '{}';

-- 2. Stations a partner pushes to us are stored as OCPI_PUSH, which the original check left out.
alter table public.charging_stations drop constraint if exists charging_stations_data_source_check;
alter table public.charging_stations add constraint charging_stations_data_source_check
  check (data_source in ('OCPI_CPO', 'OCPI_PUSH', 'SIMULATED', 'CUSTOM_ADAPTER'));

-- 3. New columns
alter table public.charging_providers add column if not exists last_full_sync_at timestamptz;
alter table public.charging_stations add column if not exists time_zone text;
alter table public.charging_connectors add column if not exists tariff_ids text; -- comma-separated OCPI tariff ids

-- 4. Only partners that are live may be read by the public. Until now anyone could read a partner that was
--    still being set up, and the address of its OCPI server.
drop policy if exists "Public read active providers metadata" on public.charging_providers;
create policy "Public read active providers metadata"
  on public.charging_providers for select to anon, authenticated
  using (integration_status in ('ACTIVE', 'DEGRADED', 'SIMULATED'));

revoke select on public.charging_providers from anon, authenticated;
grant select (id, provider_name, adapter_type, country_code, party_id, ocpi_version, integration_status,
  sync_interval_seconds, is_simulated, supports_tariffs, supports_sessions, supports_cdrs, last_sync_at)
  on public.charging_providers to anon, authenticated;

drop policy if exists "Public read published charging stations" on public.charging_stations;
create policy "Public read published charging stations"
  on public.charging_stations for select to anon, authenticated
  using (publish_allowed and exists (select 1 from public.charging_providers p where p.id = charging_stations.provider_id));

drop policy if exists "Public read evse status" on public.charging_evse;
create policy "Public read evse status"
  on public.charging_evse for select to anon, authenticated
  using (exists (select 1 from public.charging_stations s where s.id = charging_evse.station_id));

drop policy if exists "Public read connector specs" on public.charging_connectors;
create policy "Public read connector specs"
  on public.charging_connectors for select to anon, authenticated
  using (exists (select 1 from public.charging_evse e where e.id = charging_connectors.evse_id));

drop policy if exists "Public read station tariffs" on public.station_tariffs;
create policy "Public read station tariffs"
  on public.station_tariffs for select to anon, authenticated
  using (exists (select 1 from public.charging_providers p where p.id = station_tariffs.provider_id));
