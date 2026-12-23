-- Zeon 273 stations migration for Supabase
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-001', 'AEROHUB CHENNAI AIRPORT - Domestic Parking | Ground Floor - C 03 [ Parking fees Applicable ]', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-002', 'AEROHUB CHENNAI AIRPORT - International Parking | Ground Floor - F8 [ Parking fees Applicable ]', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-003', 'Alampatti | Hotel Temple City', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-004', 'Alwarpet | The Raintree', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-005', 'Aminjikarai, Chennai | Ampa Skyone [ Parking fees Applicable ]', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-006', 'Anaikatti | SR Jungle Resort', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-007', 'Aravakurichi, Karur | Zeon Charging', 'Zeon', 'Karur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-008', 'Arumbakkam | SAF Games village', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-009', 'Attur | A2B, KFC, Junior Kuppanna', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-010', 'Attur | Vazhapadi | Muthumalai Murugan Kovil', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-011', 'Avinashi | Annapoorna', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-012', 'Avinashi | Junior Kuppanna', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-013', 'Ayyankottai | Temple City Xpress', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-014', 'Ayyappaa Weigh Bridge | Pollachi', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-015', 'Bangaram, Kallakurichi | New Vasantha Bhavan', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-016', 'Batlagundu | Zeon Charging', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-017', 'Bilichi | ILAI The Taste of South', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-018', 'Chengapalli | Chola Café', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-019', 'Chennai | Arumbakkam | Prestige Polygon', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-020', 'Chennai | Grand Square Mall', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-021', 'Chennai | Max Showroom', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-022', 'Chennai | Mugalivakkam | Zeon X Raptee HV HQ', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-023', 'Chennai | Near Poonamalle Post Office', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-024', 'Chennai | Nungambakkam | Prestige Palladium Bayan', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-025', 'Chennai | Olympia Cyberspace', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-026', 'Chennai | Olympia Tech Park', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-027', 'Chennai | Porur | RMZ one Paramount', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-028', 'Chennai | Thousand Lights | Prestige Zackria Metropolitan', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-029', 'Chithode | Texvalley Mall', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-030', 'Coimbatore  | Peelamedu | Fun Republic Mall', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-031', 'Coimbatore | Brookefields Mall', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-032', 'Coimbatore | Dvara Siruvani', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-033', 'Coimbatore | ISHA YOGA CENTRE', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-034', 'Coimbatore | Mango Hills Resort', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-035', 'Coimbatore | Mk Residency', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-036', 'Coimbatore | Radisson Blu Hotel', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-037', 'Coimbatore | Royal Care Hospital', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-038', 'Coimbatore | Saravanampatti | Local Chai Club', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-039', 'Coimbatore | Sport Hive | Coz Coffee', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-040', 'Coimbatore | Sunny Side Apartment', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-041', 'Coimbatore | The Lakshmi Mills', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-042', 'Coimbatore | Town Hall | Metro Park Inn', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-043', 'Coimbatore | ZIBE by GRT Hotel', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-044', 'Coonoor | Wellington Gymkhana Club ( Restricted Access - Guests only )', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-045', 'Courtallam | Five Falls Resort', 'Zeon', 'Tuticorin', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-046', 'Cuddalore | ARGUNT AGGREGATES PRIVATE LIMITED', 'Zeon', 'Cuddalore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-047', 'Deevattipatti | Hotel Sarvesh', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-048', 'Dharapuram | Hotel Apoorvaa Express', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-049', 'Dharapuram | Salem RR Briyani', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-050', 'Dindigul | Hotel Apoorva', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-051', 'Dindigul | Menu 99', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-052', 'Dindigul | TATA Motors Kaveri', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-053', 'Dindigul | Vel Saravana Bhavan', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-054', 'Egmore | 125 Pantheon', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-055', 'Erode | Milky Mist Cafe - Sathy Highway', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-056', 'Erode | Sri Mayon Sports Academy', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-057', 'Erode | Thamarakarai | Moonwalk Resort', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-058', 'Erode | Victory Tata Showroom', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-059', 'Erode | Westside, Barbeque Nation', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-060', 'Fort Station Road, Trichy | Navaneetha Silks', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-061', 'Gedilam, Ulundurpet | Sri Balaji Ariyas', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-062', 'Gingee | Maurya Residency', 'Zeon', 'Tindivanam', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-063', 'Gobichettipalayam | Zeon Cinemas', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-064', 'GRT Hotels |  Yercaud', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-065', 'Hopes College | Erode Amman Mess', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-066', 'Hosur | The Chennai Silks | A2B', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-067', 'Hotel Saravana Bhavan | Kancheepuram', 'Zeon', 'Kanchipuram', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-068', 'Hotel Vahini Grand | Komarapalayam | Hotel Sri Saravana Bhavan Classic', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-069', 'Injambakkam, Chennai | Redwoods Resort', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-070', 'Kallakurichi | District Collector Office', 'Zeon', 'Villupuram', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-071', 'Kanchipuram | Dindigul Thalappakatti Restaurant', 'Zeon', 'Kanchipuram', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-072', 'Kanchipuram | Regency by GRT Hotels', 'Zeon', 'Kanchipuram', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-073', 'Kannur | Kannapuram Service Co-operative Bank', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-074', 'Kannur | Koodali SCB | Chalode', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-075', 'Kannur | Town SC Bank Thana Branch', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-076', 'Karaikudi | Zeon J.J EV Charging Station', 'Zeon', 'Thanjavur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-077', 'Kariapatti,  Madurai | Mangalam Residency', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-078', 'Karumarampalayam | Moorthi Complex', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-079', 'Karumathampatti | Hotel Saravana Bhavan', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-080', 'Karur | AKR Textile Karur | Kongu Mess Covai Road', 'Zeon', 'Karur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-081', 'Karur | Hotel Le bond', 'Zeon', 'Karur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-082', 'Karur | Hotel Subbanna', 'Zeon', 'Karur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-083', 'Kodaikanal | Country Club Valley Vista', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-084', 'Kodaikanal | Dvara', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-085', 'Kodaikanal | Great Trails by GRT Hotels', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-086', 'Kodaikanal | Hotel Kodai International', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-087', 'Kodaikanal | JC Residency', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-088', 'Kodaikanal | Kodai Resort', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-089', 'Kodaikanal | Mango Hills Resort', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-090', 'Kodaikkanal | Green Pastures Kodaikanal by Hill Country', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-091', 'Kolarpatti | Sungam | MDS Bakes', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-092', 'Kolli Hills | Silverline Retreat Hotel', 'Zeon', 'Namakkal', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-093', 'Kondotty | KFC', 'Zeon', 'Vellore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-094', 'Kotagiri | Lakshmi Retreat', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-095', 'Kotagiri | Triple ''E'' Resorts', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-096', 'Kovilpatti | Sattur | Ganesh Bakery', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-097', 'Koyambedu | SAF Games Village Apartment', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-098', 'Krishnagiri | KFC, Burger King, Saravana Bhavan, McDonalds', 'Zeon', 'Hosur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-099', 'Kulithalai | Nimalan Food Court', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-100', 'Kuniyamuthur, Coimbatore | Krishna and Company', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-101', 'Madurai  |  Poppys Hotel', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-102', 'Madurai - Parking 1 | Velammal Hospital and Medical College', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-103', 'Madurai - Parking 2 | Velammal Hospital and Medical College', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-104', 'Madurai | Grand Madurai by GRT  Hotels', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-105', 'Madurai | JC Residency', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-106', 'Madurai | Regency by GRT Hotels', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-107', 'Madurai | Temple City Keeladi', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-108', 'Maduranthakam | Only Coffee', 'Zeon', 'Chengalpattu', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-109', 'Maduravoyal, Chennai | Omeha Paradise', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-110', 'Mak Controls Test | Coimbatore', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-111', 'Mamallapuram | Radisson Blu Resort Temple Bay', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-112', 'Mamandur | Ram Residency | Manoj Bhavan', 'Zeon', 'Chengalpattu', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-113', 'Marakkanam | Mango Hill Hotel Shallow Beach', 'Zeon', 'Tindivanam', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-114', 'Mathampalayam | Kovai Bakes', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-115', 'Meenkarai | Iyappa weigh bridge', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-116', 'Melur | Madurai | Zeon X A.N Energy Solutions', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-117', 'Mettupalayam | Zeon Charging Station Opposite to KFC', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-118', 'Mountain Retreat Kodai', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-119', 'Mundiyampakkam | Adyar Anandha Bhavan', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-120', 'Nagercoil, Thovalai  | Carnival City', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-121', 'Naidumangalam, Tiruvannamalai | Thenmozhi Grand Inn (Atithi Bhavan)', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-122', 'Namakkal |  Jaya Palace', 'Zeon', 'Namakkal', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-123', 'Near Thoppur Toll Plaza | Arabian Garden Seafood Restaurant', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-124', 'Oddanchatram | Hotel Apoorva', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-125', 'Omalur | Aasai Aasai Anandha Bhavan', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-126', 'Omalur | Chola Cascade', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-127', 'Omalur | Sree Akshaya Bhavanam', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-128', 'Ongole | Zeon Charging Guntur - Chennai Hwy', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-129', 'Ooty | British Cliff Club Resort', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-130', 'Ooty | Club Mahindra Resort | Danish Villa', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-131', 'Ooty | Deccan Park Resort', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-132', 'Ooty | Delightz Inn Resorts', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-133', 'Ooty | Derby Green | Club Mahindra Resort', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-134', 'Ooty | Hotel Gem Park', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-135', 'Ooty | Hotel Glanton Manor', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-136', 'Ooty | Ootacamund Club', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-137', 'Ooty | Welcome Heritage Ayatana', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-138', 'Ooty | Yantra Leisures', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-139', 'Ottapalam | Zeon X Vibha EV charging | Manthara Garments & Ladies Tailoring', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-140', 'Palani |  Sri Rajalakshmi Hotel', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-141', 'Palani | Sakra Towers', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-142', 'Palani Adivaram | Sree Anaanda Ganapathy Hotels', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-143', 'Palladam | SA Residency', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-144', 'Pallikonda | Hotel Aryaas Veg', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-145', 'Pallikonda, Kalanipakkam | Hotel Sri Lakshmi', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-146', 'Panjampatti, Dindigul | Sri Yogiram Grand Mahal', 'Zeon', 'Dindigul', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-147', 'Paramakudi | Sri Meenakshi Bavan', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-148', 'Perundurai | Katteeri''s | Sri Kongu Bakes', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-149', 'Perundurai | MDS Bakes', 'Zeon', 'Erode', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-150', 'Pettavaithalai | SF Mahal', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-151', 'Pollachi - Udumalai-Palani Highway  | MDS Bakes', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-152', 'Pollachi | Amutha Surabhi', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-153', 'Pollachi | Amutha Surabhi Express', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-154', 'Pollachi | Arunachalam Mahal', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-155', 'Pollachi | Ibex River Resort', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-156', 'Pongalur | Hotel Apoorva', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-157', 'Poonamallee Bypass, Chennai | Sri Sugam Travels', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-158', 'Raajavirundhu Family Restaurant | Omalur', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-159', 'Rajapalayam | Ananda Garden', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-160', 'Ramanathapuram  | Hotel Coral Residency', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-161', 'Ramanathapuram | Keerthi Residency', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-162', 'Ramanathapuram | Viceroy Residency Manor', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-163', 'Rameswaram | Hotel Star palace', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-164', 'Rameswaram | Vinayaga by Poppys', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-165', 'Rasipuram | A2B', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-166', 'Regency Palani by GRT Hotels', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-167', 'Salem  | Chennai Silks', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-168', 'Salem | Dharan Multispeciality Hospital', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-169', 'Salem | Grand Estancia', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-170', 'Salem | Omalur Toll Plaza | Salem VS Biriyani', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-171', 'Salem | Radisson Blu Hotel', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-172', 'Salem | Sri Aaharam''s Veg Multi Cuisine Restaurant', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-173', 'Salem | Zibe GRT Hotel', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-174', 'Samayapuram | Gowri Parvathi Bhavan', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-175', 'Sankagiri | Sree Saravana Bhavan', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-176', 'Saravanampatti | Opposite South Indian Cafe', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-177', 'Sathyamangalam | Jayasakthi Cinemas', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-178', 'Seelanaickenpatti, Salem | Dindigul Thalappakatti Restaurant', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-179', 'Shambala Yercaud', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-180', 'Sholinganallur, Chennai | Fresh2day', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-181', 'Shoolagiri | D Square Mall', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-182', 'SteamA Station', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-183', 'Suite_TestStation', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-184', 'T - Nagar | Grand Chennai by GRT Hotels', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-185', 'T - Nagar | Grand Chennai by GRT Hotels | Chennai', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-186', 'T.Nagar | Chennai | Mango Hill Central', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-187', 'Tanjore Road, Trichy | Navaneetha Silks', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-188', 'Thachur,  Kallakurichi | Adyar Ananda Bhavan', 'Zeon', 'Kallakurichi', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-189', 'Thalaivasal | Nellai Karupatti Coffee', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-190', 'Thanjavur | A2B | Hotel Grand Ashok', 'Zeon', 'Thanjavur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-191', 'Thanjavur | GReaT Trails Riverview Resort', 'Zeon', 'Thanjavur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-192', 'Thanjavur | Hotel NN Palace', 'Zeon', 'Thanjavur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-193', 'Thanjavur | Jayaraj Karz - Vallam Pudur Sethi', 'Zeon', 'Thanjavur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-194', 'Thanjavur | The Emerald', 'Zeon', 'Thanjavur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-195', 'Thathayangarpatty, Namakkal | Iniya Poorna Restaurant', 'Zeon', 'Namakkal', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-196', 'Theni | Hotel Theni International', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-197', 'Theni | Hotel Western Gatz', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-198', 'Theni | Zeon X Ananji', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-199', 'Theni | Zeon X Sureka Madurapuri', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-200', 'Thennilai, Karur | A2B', 'Zeon', 'Karur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-201', 'Thirukadaiyur | Hotel Mookambigai Residency', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-202', 'Thirunelveli | Edathuva Fuels', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-203', 'Thiruvanmiyur | Holidays Inn', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-204', 'Thiruvannamalai | Leaf Hotel', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-205', 'Thudiyalur | Darza Resorts', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-206', 'Tindivanam | Amirtha Veg Restaurant & Tea Time', 'Zeon', 'Tindivanam', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-207', 'Tindivanam | Hotel Saravana Bhavan', 'Zeon', 'Tindivanam', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-208', 'Tindivanam | Thala Tea Time', 'Zeon', 'Tindivanam', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-209', 'Tirumangalam | Hotel Temple City', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-210', 'Tirunelveli | Regency by GRT Hotels', 'Zeon', 'Tuticorin', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-211', 'Tiruppur | Hotel Sri Sakthi', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-212', 'Tiruppur | RK Residency', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-213', 'Tiruppur | Sri Sakthi Cinemas', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-214', 'Tiruppur | The Mayberry Boutique, A Bergamont Hotel', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-215', 'Tiruppur | Zeon Test', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-216', 'Tirupur | Pantaloons (Tirupur - Avinashi Rd)', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-217', 'Tiruvannamalai | Ashreya Suites', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-218', 'Tiruvannamalai | Chola Hotel Resorts', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-219', 'Tiruvannamalai | Ramana Towers | Amrutham Andhra Restaurant', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-220', 'Trichy | Ammikal Square | Kanchivaram Cafe', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-221', 'Trichy | Dindigul Main road | Kaveri Garage', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-222', 'Trichy | Hotel Balaji Ariyas', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-223', 'Trichy | TATA Motors Kaveri', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-224', 'Trichy | Viralimalai | Hotel Arun Cafe', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-225', 'Tuticorin | Regency by GRT Hotels', 'Zeon', 'Tuticorin', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-226', 'TVS Toll Gate Road, Trichy | The Chennai Silks', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-227', 'Udumalpet  | Thangammal Complex', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-228', 'Ukkadam | Zeon x Silent Savari Auto and Company', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-229', 'Ulundurpet | Cafe Udupi Ruchi, A2B', 'Zeon', 'Kallakurichi', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-230', 'Ulundurpet | Hotel Sri Vasantha Bhavan', 'Zeon', 'Kallakurichi', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-231', 'Usilampatti | PVR TYRES', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-232', 'Usilampatti, Theni Road | PVR Tyres', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-233', 'Valparai | Ibex Stays & Trails', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-234', 'Vaniyambadi | KFC', 'Zeon', 'Vellore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-235', 'Velankanni | Hotel golden sand', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-236', 'Vellore | RB Business Centre', 'Zeon', 'Vellore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-237', 'Vellore | Regency Samera by GRT Hotels', 'Zeon', 'Vellore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-238', 'Veppur | Hotel Lemon', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-239', 'Veppur | Hotel Sri Anandhas', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-240', 'Vijayamangalam Toll | Pannaiyar Bakes', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-241', 'Vijayamangalam Toll Plaza |  Kongunadu Mess', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-242', 'Vikravandi | Arutperun Jothi EV charging', 'Zeon', 'Villupuram', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-243', 'Viluppuram | Arutperun Jothi EV charging', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-244', 'Virudhachalam | Hotel Shree Bhawan  Pure-Veg Restaurant', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-245', 'Virudhunagar | Saravana Autos', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-246', 'Walayar | A2B', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-247', 'Walayar | A2B, KFC, Star Biriyani', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-248', 'Yelagiri | AR Thanga kotai ( Entry Fees Applicable ]', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-249', 'Yelagiri | Hotel Emerald Dove', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-250', 'Yelagiri | Hotel SNS Grand INN', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-251', 'Yelagiri | P A Resort', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-252', 'Yercaud | Mango Hills Resort', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-253', 'Zeon x TATA.ev |  Thrissur | Chennai Ananda Bhavan', 'Zeon', 'Chennai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-254', 'Zeon x TATA.ev | Alangulam | Sree Alagu Drive Inn', 'Zeon', 'Tuticorin', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-255', 'Zeon x TATA.ev | Annur | Hotel Apoorvaa - Pure Veg Restaurant', 'Zeon', 'Coimbatore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-256', 'Zeon x TATA.ev | Aravakurichi | Kings Cafe', 'Zeon', 'Karur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-257', 'Zeon x TATA.ev | Dharapuram | Apoorva Restaurant', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-258', 'Zeon x TATA.ev | Kangeyam | Sree Annapoorna', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-259', 'Zeon x TATA.ev | Karaikudi | Hotel Malar', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-260', 'Zeon x Tata.ev | Konganapuram | Aurora Ice Cream', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-261', 'Zeon x TATA.ev | Lakshmi Mills, Trichy Rd, Palladam | Pushpa Vilas', 'Zeon', 'Tiruchirappalli', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-262', 'Zeon x TATA.ev | Marakanam | Ramakrishna veg Restaurant', 'Zeon', 'Tamil Nadu Transit Hub', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-263', 'Zeon x TATA.ev | Mettupalayam | Aara Plaza', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-264', 'Zeon x TATA.ev | Omalur | Aasai Aasai Anandha Bhavan Delight', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-265', 'Zeon x TATA.ev | Ooty | Kemp''s Cave', 'Zeon', 'Ooty', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-266', 'Zeon x TATA.ev | Perambalur | Aswins Veg Restaurant', 'Zeon', 'Perambalur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-267', 'Zeon x TATA.ev | Sankagiri | Hotel Gowri Sankar, Hotel Mountain Delights', 'Zeon', 'Salem', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-268', 'Zeon x TATA.ev | Tindivanam | Aha Karuppatti Coffee', 'Zeon', 'Tindivanam', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-269', 'Zeon x TATA.ev | Tiruppur - Palladam rd | Zudio', 'Zeon', 'Tiruppur', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-270', 'Zeon x TATA.ev | Tuticorin | Authoor Mani Hotel', 'Zeon', 'Tuticorin', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-271', 'Zeon x TATA.ev | Ulundurpet | Annapurana Hotel (Omni Bus Associations)', 'Zeon', 'Kallakurichi', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-272', 'Zeon x TATA.ev | Vadippatti | Hotel Temple City', 'Zeon', 'Madurai', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;
insert into public.stations (id, name, brand, town, state, km, detour_km, price_label, sample_available, sample_total, open_now, hours, amenities, connectors)
values ('zeon-273', 'Zeon x TATA.ev | Vaniyambadi  | Arabian Garden Sea Food Restaurant', 'Zeon', 'Vellore', 'Tamil Nadu', null, 0.5, '₹21–25 / kWh', 2, 2, true, '24 hours', '{"Zeon Fast Charger","Restrooms","Parking"}', '[{"type": "CCS2", "kw": 120, "count": 2}]'::jsonb)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  town = excluded.town,
  state = excluded.state,
  price_label = excluded.price_label,
  open_now = excluded.open_now,
  hours = excluded.hours,
  amenities = excluded.amenities,
  connectors = excluded.connectors;