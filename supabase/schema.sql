-- ============================================================
-- Beauty Studio — Supabase PostgreSQL Schema & Seed Data
-- Run this script in Supabase SQL Editor to initialize tables.
-- ============================================================

-- 1. Services table
create table if not exists public.services (
  id text primary key,
  name text not null,
  category text not null check (
    category in ('3D Art', 'Gel Polish', 'French Manicure', 'Nail Extension', 'Express Manicure')
  ),
  price integer not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes >= 15),
  description text not null default '',
  swatch text not null default '#254EDB',
  image_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Nail Artists table
create table if not exists public.artists (
  id text primary key,
  name text not null,
  avatar_url text not null default '',
  bio text not null default '',
  email text unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Bookings table
create table if not exists public.bookings (
  id text primary key,
  booking_code text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null,
  service_id text not null references public.services(id) on delete restrict,
  artist_id text not null references public.artists(id) on delete restrict,
  booking_date date not null,
  booking_time text not null,
  custom_design_url text,
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'completed', 'cancelled')
  ),
  total_price integer not null check (total_price >= 0),
  dp_amount integer not null check (dp_amount >= 0),
  notes text,
  created_at timestamptz not null default now()
);

-- Prevent double-booking the same artist at the exact same date & time for active bookings
create unique index if not exists idx_bookings_no_double_book
  on public.bookings (artist_id, booking_date, booking_time)
  where status <> 'cancelled';

create index if not exists idx_bookings_date on public.bookings (booking_date);
create index if not exists idx_bookings_code on public.bookings (booking_code);
create index if not exists idx_bookings_phone on public.bookings (customer_phone);

-- 4. Blocked Slots table
create table if not exists public.blocked_slots (
  id text primary key,
  artist_id text not null, -- 'all' or artists.id
  date date not null,
  time_slot text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_blocked_slots_date on public.blocked_slots (date);

-- ============================================================
-- Row Level Security (RLS)
-- Demo-friendly policies so the Next.js anon client can read/write
-- while you can tighten admin/artist policies with Supabase Auth later.
-- ============================================================
alter table public.services enable row level security;
alter table public.artists enable row level security;
alter table public.bookings enable row level security;
alter table public.blocked_slots enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.services to anon, authenticated;
grant select, insert, update, delete on table public.artists to anon, authenticated;
grant select, insert, update, delete on table public.bookings to anon, authenticated;
grant select, insert, update, delete on table public.blocked_slots to anon, authenticated;

drop policy if exists "Public read services" on public.services;
create policy "Public read services" on public.services for select using (true);

drop policy if exists "Public write services (demo)" on public.services;
create policy "Public write services (demo)" on public.services for all using (true) with check (true);

drop policy if exists "Public read artists" on public.artists;
create policy "Public read artists" on public.artists for select using (true);

drop policy if exists "Public read bookings" on public.bookings;
create policy "Public read bookings" on public.bookings for select using (true);

drop policy if exists "Public insert bookings" on public.bookings;
create policy "Public insert bookings" on public.bookings for insert with check (true);

drop policy if exists "Public update bookings (demo)" on public.bookings;
create policy "Public update bookings (demo)" on public.bookings for update using (true) with check (true);

drop policy if exists "Public delete bookings (demo)" on public.bookings;
create policy "Public delete bookings (demo)" on public.bookings for delete using (true);

drop policy if exists "Public access blocked_slots (demo)" on public.blocked_slots;
create policy "Public access blocked_slots (demo)" on public.blocked_slots for all using (true) with check (true);

-- ============================================================
-- Seed Initial Catalog & Artists
-- ============================================================
insert into public.services (id, name, category, price, duration_minutes, description, swatch, image_url, sort_order)
values
  ('svc-aurora-glaze', 'Aurora Glaze', 'Gel Polish', 185000, 75, 'Gel semi-permanen dengan kilau aurora yang berubah warna di bawah cahaya.', '#D9B8C4', '/images/hero-nails.jpg', 1),
  ('svc-blush-botanic', 'Blush Botanic', 'Gel Polish', 165000, 60, 'Nude pink hangat dengan aksen daun kecil di satu kuku aksen.', '#E8C5C0', '/images/cat-gel-polish.jpg', 2),
  ('svc-opera-french', 'Opera French', 'French Manicure', 150000, 60, 'French klasik garis tegas di ujung kuku, finishing glossy.', '#ECEEF2', '/images/cat-french.jpg', 3),
  ('svc-velvet-cocoa', 'Velvet Cocoa', 'French Manicure', 160000, 75, 'French versi hangat dengan ujung cokelat susu dan base cream.', '#C8A792', '/images/svc-glitter-french.jpg', 4),
  ('svc-sculpted-pearl', 'Sculpted Pearl', '3D Art', 285000, 120, 'Sculpting mutiara dan charm kecil, ditata asimetris di dua kuku.', '#E6E2DC', '/images/cat-3d-art.jpg', 5),
  ('svc-golden-thread', 'Golden Thread', '3D Art', 310000, 150, 'Benang emas halus yang dianyam manual di atas base gel tipis.', '#C5A46D', '/images/svc-minimal-white.jpg', 6),
  ('svc-almond-lift', 'Almond Lift', 'Nail Extension', 375000, 150, 'Extension tip bentuk almond panjang sedang, menyatu rapi dengan kuku asli.', '#E7D5CB', '/images/cat-extension.jpg', 7),
  ('svc-square-glass', 'Square Glass', 'Nail Extension', 350000, 135, 'Extension square pendek dengan efek kaca bening di dua kuku.', '#D5DFE6', '/images/svc-square-glass.jpg', 8),
  ('svc-quick-blush', 'Quick Blush', 'Express Manicure', 89000, 30, 'Pemolesan cepat satu warna, cocok untuk jeda makan siang.', '#E3BFC4', '/images/svc-quick-blush.jpg', 9),
  ('svc-bare-care', 'Bare Care', 'Express Manicure', 75000, 30, 'Perawatan kutikula dan penguatan kuku tanpa cat, diakhiri minyak kutikula.', '#EAE6DF', '/images/cat-express.jpg', 10)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  price = excluded.price,
  duration_minutes = excluded.duration_minutes,
  description = excluded.description,
  swatch = excluded.swatch,
  image_url = excluded.image_url,
  sort_order = excluded.sort_order;

insert into public.artists (id, name, avatar_url, bio, email, is_active)
values
  ('art-larissa', 'Larissa Prameswari', '/images/artist-larissa.jpg', 'Lead stilist. Spesialis 3D art dan penataan charm — tangan paling sabar di studio.', 'larissa@beautystudio.id', true),
  ('art-nabila', 'Nabila Rahma', '/images/artist-nabila.jpg', 'Stilis senior. Spesialis gel polish dan french dengan garis yang selalu lurus.', 'nabila@beautystudio.id', true),
  ('art-chika', 'Chika Ayu', '/images/artist-chika.jpg', 'Stilis. Andal express manicure dan perawatan kuku tanpa cat.', 'chika@beautystudio.id', true)
on conflict (id) do update set
  name = excluded.name,
  avatar_url = excluded.avatar_url,
  bio = excluded.bio,
  email = excluded.email,
  is_active = excluded.is_active;

-- ============================================================
-- Storage Bucket for Customer Design Reference Uploads
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('design-references', 'design-references', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728;

do $$
begin
  create policy "Public read design references"
    on storage.objects for select
    using (bucket_id = 'design-references');
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Public upload design references"
    on storage.objects for insert
    with check (bucket_id = 'design-references');
exception when duplicate_object then null;
end $$;
