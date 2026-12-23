-- Create stations table
create table if not exists public.stations (
  id text primary key,
  name text not null,
  brand text not null,
  town text not null,
  state text default 'Tamil Nadu',
  km numeric,
  detour_km numeric,
  price_label text,
  sample_available integer default 0,
  sample_total integer default 0,
  open_now boolean default true,
  hours text default '24 hours',
  amenities text[] default '{}',
  connectors jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- Enable RLS
alter table public.stations enable row level security;

-- Policy to allow anonymous read
drop policy if exists "Allow public read access" on public.stations;
create policy "Allow public read access" on public.stations
  for select using (true);

-- Insert / Upsert stations
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('chn-01', 'Alandur Metro Station Hub', 'Tata Power EZ', 'Chennai', 'Tamil Nadu', 15, 0.1, '₹18–21 / kWh', 3, 4, true, '24 hours', '{"Metro connectivity","Parking","Restrooms"}', '[{"type": "CCS2", "kw": 60, "count": 2}, {"type": "Type 2", "kw": 22, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('chn-02', 'Nexus Vijaya Mall Vadapalani', 'Jio-bp pulse', 'Chennai', 'Tamil Nadu', 18, 0.5, '₹20–24 / kWh', 2, 4, true, '10 am – 11 pm', '{"Shopping Mall","Food Court","Restrooms","Multiplex"}', '[{"type": "CCS2", "kw": 120, "count": 2}, {"type": "Type 2", "kw": 7, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('cgl-01', 'GST Road Highway Plaza', 'Tata Power EZ', 'Chengalpattu', 'Tamil Nadu', 58, 0.4, '₹18–22 / kWh', 2, 3, true, '24 hours', '{"Restrooms","Café","Parking"}', '[{"type": "CCS2", "kw": 60, "count": 2}, {"type": "Type 2", "kw": 22, "count": 1}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('cgl-02', 'Mahindra World City Hub', 'Statiq', 'Chengalpattu', 'Tamil Nadu', 64, 3.2, '₹20–24 / kWh', 1, 2, true, '6 am – 11 pm', '{"Parking","Wi-Fi"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('vpm-02', 'Tindivanam Toll Rest Stop', 'Jio-bp pulse', 'Tindivanam', 'Tamil Nadu', 122, 0.2, '₹19–23 / kWh', 0, 2, true, '24 hours', '{"Fuel station","Restrooms"}', '[{"type": "CCS2", "kw": 60, "count": 1}, {"type": "Bharat DC-001", "kw": 15, "count": 1}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('tin-01', 'Aha Karuppatti Coffee Station', 'Zeon', 'Tindivanam', 'Tamil Nadu', 128, 0.3, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Café","Restrooms","Seating area"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('vpm-01', 'Villupuram Bypass Food Court', 'ChargeZone', 'Villupuram', 'Tamil Nadu', 162, 0.8, '₹22–26 / kWh', 3, 3, true, '24 hours', '{"Restaurant","Restrooms","Shaded parking"}', '[{"type": "CCS2", "kw": 180, "count": 2}, {"type": "CHAdeMO", "kw": 50, "count": 1}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('pmb-01', 'Perambalur NH Motel', 'Zeon', 'Perambalur', 'Tamil Nadu', 265, 1.1, '₹21–25 / kWh', 1, 2, false, '7 am – 10 pm', '{"Restaurant","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('pmb-02', 'Hotel Aswins Veg NH45 Bay', 'Relux Electric', 'Perambalur', 'Tamil Nadu', 270, 0.3, '₹19–22 / kWh', 2, 3, true, '24 hours', '{"Pure Veg Restaurant","Restrooms","EV Charging Bay"}', '[{"type": "CCS2", "kw": 60, "count": 2}, {"type": "Type 2", "kw": 22, "count": 1}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('try-02', 'Samayapuram Temple Road', 'Statiq', 'Tiruchirappalli', 'Tamil Nadu', 310, 1.6, '₹18–22 / kWh', 2, 3, true, '5 am – 11 pm', '{"Tea stall","Parking"}', '[{"type": "CCS2", "kw": 60, "count": 2}, {"type": "CHAdeMO", "kw": 50, "count": 1}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('try-03', 'Gowri Parvathi Bhavan Hub', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', 318, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Restaurant","Restrooms","Coffee Shop"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('try-01', 'Trichy Ring Road Charging Bay', 'Tata Power EZ', 'Tiruchirappalli', 'Tamil Nadu', 322, 2.4, '₹22–26 / kWh', 4, 6, true, '24 hours', '{"Mall","Food court","Restrooms","Wi-Fi"}', '[{"type": "CCS2", "kw": 180, "count": 4}, {"type": "Type 2", "kw": 22, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('mdu-02', 'Melur Road EV Point', 'Zeon', 'Melur', 'Tamil Nadu', 418, 0.6, '₹18–21 / kWh', 1, 3, true, '6 am – 10 pm', '{"Parking","Restrooms"}', '[{"type": "CCS2", "kw": 60, "count": 2}, {"type": "Type 2", "kw": 22, "count": 1}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('mdu-03', 'BP Othakadai NH 45H Station', 'Statiq', 'Melur', 'Tamil Nadu', 432, 0.4, '₹20–24 / kWh', 2, 2, true, '24 hours', '{"Fuel Station","Convenience Store","Restrooms"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('mdu-01', 'Madurai Mattuthavani Hub', 'ChargeZone', 'Madurai', 'Tamil Nadu', 452, 1.9, '₹20–24 / kWh', 2, 3, true, '24 hours', '{"Bus terminus","Restrooms","Food"}', '[{"type": "CCS2", "kw": 120, "count": 3}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  km = excluded.km,
  detour_km = excluded.detour_km,
  price_label = excluded.price_label,
  sample_available = excluded.sample_available,
  sample_total = excluded.sample_total,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
-- Create availability tracking schema
CREATE TABLE IF NOT EXISTS public.station_status (
  station_id text PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('available', 'occupied', 'offline', 'unknown')),
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Supabase Realtime replication
-- Note: This requires superuser or adequate permissions on the DB
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.station_status;

-- Enable Row Level Security
ALTER TABLE public.station_status ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read station status
CREATE POLICY "Public Read" ON public.station_status FOR SELECT USING (true);

-- Restrict updates to authenticated users or service role
CREATE POLICY "Authenticated Update" ON public.station_status FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Service Role Full Access" ON public.station_status FOR ALL TO service_role USING (true);
