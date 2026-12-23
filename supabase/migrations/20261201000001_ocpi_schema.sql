-- ChargeMate OCPI 2.2.1 Integration Schema for Supabase PostgreSQL
-- Preserves existing public.stations table (`supabase_stations_migration.sql`)
-- and adds normalized OCPI 2.2.1 eMSP entities, credential isolation,
-- immutable EVSE status history for future ML predictions, and sync auditing.

-- 1. Safe extension setup
create extension if not exists pgcrypto;

-- Attempt PostGIS activation in extensions schema when permitted by Supabase role
do $$
begin
  create extension if not exists postgis with schema extensions;
exception when insufficient_privilege or undefined_file then
  raise notice 'PostGIS extension not enabled automatically; spatial queries will use indexed lat/lng + Haversine fallback.';
end
$$;

-- ============================================================================
-- 1. charging_providers
-- Stores operator metadata and sync state ONLY (never stores raw tokens).
-- ============================================================================
create table if not exists public.charging_providers (
  id uuid primary key default gen_random_uuid(),
  provider_name text not null,
  adapter_type text not null default 'OCPI_2_2_1'
    check (adapter_type in ('OCPI_2_2_1', 'CUSTOM_REST', 'MOCK_CPO')),
  country_code text not null check (char_length(country_code) = 2),
  party_id text not null check (char_length(party_id) between 1 and 3),
  base_url text not null,
  versions_url text,
  ocpi_version text not null default '2.2.1',
  integration_status text not null default 'PENDING'
    check (integration_status in ('PENDING', 'DISCOVERED', 'REGISTERED', 'ACTIVE', 'DEGRADED', 'DISABLED', 'SIMULATED')),
  sync_interval_seconds integer not null default 300 check (sync_interval_seconds >= 30),
  rate_limit_rpm integer not null default 60 check (rate_limit_rpm >= 1),
  is_simulated boolean not null default false,
  supports_tariffs boolean not null default false,
  supports_sessions boolean not null default false,
  supports_cdrs boolean not null default false,
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint charging_providers_country_party_uidx unique (country_code, party_id)
);

-- ============================================================================
-- 2. provider_credentials (Server-side only: zero anon/authenticated RLS access)
-- Stores AES-256-GCM encrypted OCPI tokens and discovered module endpoint map.
-- ============================================================================
create table if not exists public.provider_credentials (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null unique references public.charging_providers(id) on delete cascade,
  encrypted_token_a text, -- Initial bootstrap token (encrypted at rest)
  encrypted_token_b text, -- Token issued by ChargeMate eMSP to CPO for inbound push
  encrypted_token_c text, -- Long-lived CPO access token returned after /credentials
  token_c_hash text,      -- SHA-256 fingerprint for audit lookup without decrypting
  endpoints_json jsonb not null default '{}'::jsonb,
  credential_status text not null default 'UNREGISTERED'
    check (credential_status in ('UNREGISTERED', 'HANDSHAKE_PENDING', 'ACTIVE', 'REVOKED', 'EXPIRED')),
  rotated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 3. charging_stations
-- Normalized OCPI Location entity linked to provider.
-- Optional bridge column legacy_station_id maps to existing public.stations(id).
-- ============================================================================
create table if not exists public.charging_stations (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.charging_providers(id) on delete cascade,
  ocpi_location_id text not null,
  legacy_station_id text,
  name text not null,
  address text not null default '',
  city text not null default '',
  postal_code text,
  state text,
  country_code text not null default 'IN' check (char_length(country_code) between 2 and 3),
  latitude numeric(9, 6) not null check (latitude between -90 and 90),
  longitude numeric(9, 6) not null check (longitude between -180 and 180),
  opening_times_json jsonb,
  publish_allowed boolean not null default true,
  data_source text not null default 'OCPI_CPO'
    check (data_source in ('OCPI_CPO', 'SIMULATED', 'CUSTOM_ADAPTER')),
  last_updated timestamptz not null,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint charging_stations_provider_location_uidx unique (provider_id, ocpi_location_id)
);

-- Add PostGIS geography column and GIST spatial index if PostGIS is available
do $$
begin
  if exists (select 1 from pg_type where typname = 'geography') then
    alter table public.charging_stations
      add column if not exists geog geography(Point, 4326)
      generated always as (st_setsrid(st_makepoint(longitude::double precision, latitude::double precision), 4326)::geography) stored;
    create index if not exists charging_stations_geog_gist_idx
      on public.charging_stations using gist (geog);
  end if;
end
$$;

-- ============================================================================
-- 4. charging_evse
-- Authoritative equipment slot (1 EVSE = 1 active charging bay, regardless of connector count).
-- Preserves both raw OCPI status and normalized ChargeMate status.
-- ============================================================================
create table if not exists public.charging_evse (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.charging_stations(id) on delete cascade,
  ocpi_evse_uid text not null,
  evse_id text, -- Optional EMI3 / eMI3 ID
  evse_status text not null default 'UNKNOWN'
    check (evse_status in ('AVAILABLE', 'CHARGING', 'RESERVED', 'BLOCKED', 'OUTOFORDER', 'INOPERATIVE', 'UNKNOWN')),
  ocpi_raw_status text not null default 'UNKNOWN',
  capabilities text not null default '[]',
  physical_reference text,
  floor_level text,
  last_updated timestamptz not null,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint charging_evse_station_uid_uidx unique (station_id, ocpi_evse_uid)
);

-- ============================================================================
-- 5. charging_connectors
-- Connectors attached to a specific EVSE. Connectors do NOT multiply EVSE capacity.
-- ============================================================================
create table if not exists public.charging_connectors (
  id uuid primary key default gen_random_uuid(),
  evse_id uuid not null references public.charging_evse(id) on delete cascade,
  ocpi_connector_id text not null,
  connector_type text not null,
  format text not null default 'CABLE' check (format in ('SOCKET', 'CABLE')),
  power_type text not null,
  max_voltage integer,
  max_amperage integer,
  max_electric_power integer, -- Watts per OCPI 2.2.1 spec
  tariff_id text,
  terms_and_conditions_url text,
  last_updated timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint charging_connectors_evse_connector_uidx unique (evse_id, ocpi_connector_id)
);

-- ============================================================================
-- 6. connector_status_history
-- Append-only EVSE state transition log for ML predictive availability training.
-- ============================================================================
create table if not exists public.connector_status_history (
  id bigint generated always as identity primary key,
  evse_id uuid not null references public.charging_evse(id) on delete cascade,
  previous_status text not null,
  current_status text not null,
  ocpi_raw_status text,
  recorded_at timestamptz not null default now(),
  source_updated_at timestamptz,
  data_source text not null default 'OCPI_CPO'
    check (data_source in ('OCPI_CPO', 'OCPI_PUSH', 'SIMULATED', 'CUSTOM_ADAPTER'))
);

-- ============================================================================
-- 7. station_tariffs
-- OCPI 2.2.1 Tariff records normalized for price & restriction display.
-- ============================================================================
create table if not exists public.station_tariffs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.charging_providers(id) on delete cascade,
  ocpi_tariff_id text not null,
  currency text not null default 'INR' check (char_length(currency) = 3),
  energy_price_per_kwh numeric(10, 4),
  flat_fee numeric(10, 2),
  parking_fee_per_hour numeric(10, 2),
  time_restrictions_summary text,
  tariff_json jsonb not null,
  last_updated timestamptz not null,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint station_tariffs_provider_tariff_uidx unique (provider_id, ocpi_tariff_id)
);

-- ============================================================================
-- 8. charging_sessions
-- OCPI 2.2.1 Session records (telemetry & ML demand foundation).
-- ============================================================================
create table if not exists public.charging_sessions (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.charging_providers(id) on delete cascade,
  ocpi_session_id text not null,
  evse_id uuid references public.charging_evse(id) on delete set null,
  start_date_time timestamptz not null,
  end_date_time timestamptz,
  kwh numeric(10, 4) not null default 0 check (kwh >= 0),
  currency text,
  total_cost_excl_vat numeric(10, 4),
  session_status text not null
    check (session_status in ('ACTIVE', 'COMPLETED', 'INVALID', 'PENDING', 'RESERVATION')),
  data_source text not null default 'OCPI_CPO'
    check (data_source in ('OCPI_CPO', 'OCPI_PUSH', 'SIMULATED')),
  last_updated timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint charging_sessions_provider_session_uidx unique (provider_id, ocpi_session_id)
);

-- ============================================================================
-- 9. charging_cdrs
-- Phase B CDR storage for cost/duration analytics and ML arrival wait estimation.
-- ============================================================================
create table if not exists public.charging_cdrs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.charging_providers(id) on delete cascade,
  ocpi_cdr_id text not null,
  evse_id uuid references public.charging_evse(id) on delete set null,
  start_date_time timestamptz not null,
  end_date_time timestamptz not null,
  total_energy_kwh numeric(10, 4) not null default 0,
  total_time_hours numeric(10, 4) not null default 0,
  total_parking_time_hours numeric(10, 4),
  currency text not null default 'INR',
  total_cost_incl_vat numeric(10, 4) not null default 0,
  cdr_json jsonb not null default '{}'::jsonb,
  last_updated timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint charging_cdrs_provider_cdr_uidx unique (provider_id, ocpi_cdr_id)
);

-- ============================================================================
-- 10. provider_sync_logs
-- Structured sync job & webhook audit log.
-- ============================================================================
create table if not exists public.provider_sync_logs (
  id bigint generated always as identity primary key,
  provider_id uuid not null references public.charging_providers(id) on delete cascade,
  sync_type text not null
    check (sync_type in ('VERSION_DISCOVERY', 'CREDENTIALS_EXCHANGE', 'LOCATIONS_FULL', 'LOCATIONS_INCREMENTAL', 'TARIFFS', 'SESSIONS', 'CDRS', 'PUSH_WEBHOOK')),
  sync_status text not null
    check (sync_status in ('STARTED', 'SUCCESS', 'PARTIAL', 'FAILED', 'RATE_LIMITED')),
  records_processed integer not null default 0,
  http_status integer,
  error_message text,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

-- ============================================================================
-- Indexes (FKs, geospatial bounding box, incremental sync, ML history queries)
-- ============================================================================
create index if not exists charging_stations_provider_id_idx on public.charging_stations (provider_id);
create index if not exists charging_stations_city_idx on public.charging_stations (lower(city));
create index if not exists charging_stations_lat_lng_idx on public.charging_stations (latitude, longitude);
create index if not exists charging_stations_last_updated_idx on public.charging_stations (last_updated desc);

create index if not exists charging_evse_station_id_idx on public.charging_evse (station_id);
create index if not exists charging_evse_status_idx on public.charging_evse (evse_status);
create index if not exists charging_evse_last_updated_idx on public.charging_evse (last_updated desc);

create index if not exists charging_connectors_evse_id_idx on public.charging_connectors (evse_id);
create index if not exists charging_connectors_type_power_idx on public.charging_connectors (connector_type, max_electric_power desc);

create index if not exists connector_status_history_evse_recorded_idx on public.connector_status_history (evse_id, recorded_at desc);
create index if not exists station_tariffs_provider_tariff_idx on public.station_tariffs (provider_id, ocpi_tariff_id);
create index if not exists charging_sessions_provider_id_idx on public.charging_sessions (provider_id, start_date_time desc);
create index if not exists charging_sessions_evse_id_idx on public.charging_sessions (evse_id);
create index if not exists charging_cdrs_provider_id_idx on public.charging_cdrs (provider_id, end_date_time desc);
create index if not exists provider_sync_logs_provider_started_idx on public.provider_sync_logs (provider_id, started_at desc);

-- ============================================================================
-- Row-Level Security (RLS)
-- Enable RLS on ALL tables in public schema.
-- Only non-sensitive public discovery entities are readable by anon/authenticated.
-- Credentials, sync logs, sessions, and CDRs have ZERO public read access.
-- Backend Spring Boot service connects with privileged DB role / service credential.
-- ============================================================================
alter table public.charging_providers enable row level security;
alter table public.provider_credentials enable row level security;
alter table public.charging_stations enable row level security;
alter table public.charging_evse enable row level security;
alter table public.charging_connectors enable row level security;
alter table public.connector_status_history enable row level security;
alter table public.station_tariffs enable row level security;
alter table public.charging_sessions enable row level security;
alter table public.charging_cdrs enable row level security;
alter table public.provider_sync_logs enable row level security;

drop policy if exists "Public read active providers metadata" on public.charging_providers;
create policy "Public read active providers metadata"
  on public.charging_providers
  for select
  to anon, authenticated
  using (integration_status <> 'DISABLED');

drop policy if exists "Public read published charging stations" on public.charging_stations;
create policy "Public read published charging stations"
  on public.charging_stations
  for select
  to anon, authenticated
  using (publish_allowed = true);

drop policy if exists "Public read evse status" on public.charging_evse;
create policy "Public read evse status"
  on public.charging_evse
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.charging_stations s
      where s.id = station_id and s.publish_allowed = true
    )
  );

drop policy if exists "Public read connector specs" on public.charging_connectors;
create policy "Public read connector specs"
  on public.charging_connectors
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read station tariffs" on public.station_tariffs;
create policy "Public read station tariffs"
  on public.station_tariffs
  for select
  to anon, authenticated
  using (true);
