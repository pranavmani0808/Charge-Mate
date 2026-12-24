-- Enquiries sent from the /partners page.
-- Visitors can add a row but never read, change or delete one.
create table if not exists public.partner_enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  interest text not null
    check (interest in ('network', 'station', 'fleet', 'api', 'equipment', 'other')),
  name text not null check (char_length(name) between 1 and 100),
  company text check (char_length(company) <= 120),
  email text not null check (char_length(email) between 3 and 254 and position('@' in email) > 1),
  phone text check (char_length(phone) <= 21),
  message text not null check (char_length(message) between 10 and 2000)
);

alter table public.partner_enquiries enable row level security;

revoke all on public.partner_enquiries from anon, authenticated;
grant insert (interest, name, company, email, phone, message)
  on public.partner_enquiries to anon, authenticated;

drop policy if exists "Anyone can send a partner enquiry" on public.partner_enquiries;
create policy "Anyone can send a partner enquiry"
  on public.partner_enquiries
  for insert
  to anon, authenticated
  with check (true);
