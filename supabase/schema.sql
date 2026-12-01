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
-- Default server-accessible policies for Next.js Route Handlers.
-- For locked-down production, uncomment the PRODUCTION RLS LOCKDOWN
-- block at the bottom after setting SUPABASE_SERVICE_ROLE_KEY.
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
drop policy if exists "Manage services policy" on public.services;
create policy "Manage services policy" on public.services for all using (true) with check (true);

drop policy if exists "Public read artists" on public.artists;
create policy "Public read artists" on public.artists for select using (true);

drop policy if exists "Public read bookings" on public.bookings;
create policy "Public read bookings" on public.bookings for select using (true);

drop policy if exists "Public insert bookings" on public.bookings;
create policy "Public insert bookings" on public.bookings for insert with check (true);

drop policy if exists "Public update bookings (demo)" on public.bookings;
drop policy if exists "Update bookings policy" on public.bookings;
create policy "Update bookings policy" on public.bookings for update using (true) with check (true);

drop policy if exists "Public delete bookings (demo)" on public.bookings;
drop policy if exists "Delete bookings policy" on public.bookings;
create policy "Delete bookings policy" on public.bookings for delete using (true);

drop policy if exists "Public access blocked_slots (demo)" on public.blocked_slots;
drop policy if exists "Manage blocked_slots policy" on public.blocked_slots;
create policy "Manage blocked_slots policy" on public.blocked_slots for all using (true) with check (true);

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

-- ============================================================
-- 5. Payments table (Midtrans transaction audit log)
-- ============================================================
create table if not exists public.payments (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  provider text not null default 'midtrans',
  provider_order_id text not null unique,
  transaction_id text,
  amount integer not null check (amount >= 0),
  payment_type text,
  transaction_status text not null default 'pending',
  fraud_status text,
  snap_token text,
  redirect_url text,
  raw_payload jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_booking_id on public.payments (booking_id);

alter table public.payments enable row level security;
grant select, insert, update, delete on table public.payments to anon, authenticated;

drop policy if exists "Public access payments (demo)" on public.payments;
drop policy if exists "Manage payments policy" on public.payments;
create policy "Manage payments policy" on public.payments for all using (true) with check (true);

-- ============================================================
-- 5b. Staff Accounts & RBAC (Supabase Auth Role Mapping)
-- ============================================================
create table if not exists public.staff_accounts (
  id text primary key,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('owner', 'admin', 'artist')),
  artist_id text references public.artists(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_staff_accounts_email on public.staff_accounts (lower(email));

alter table public.staff_accounts enable row level security;
grant select on table public.staff_accounts to authenticated;

drop policy if exists "Staff read own account" on public.staff_accounts;
create policy "Staff read own account" on public.staff_accounts
  for select to authenticated
  using (
    auth.uid() = auth_user_id
    or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

insert into public.staff_accounts (id, email, full_name, role, artist_id, is_active)
values
  ('staff-owner', 'owner@beautystudio.id', 'Studio Owner', 'owner', null, true),
  ('staff-admin', 'admin@beautystudio.id', 'Studio Admin', 'admin', null, true),
  ('staff-larissa', 'larissa@beautystudio.id', 'Larissa Prameswari', 'artist', 'art-larissa', true),
  ('staff-nabila', 'nabila@beautystudio.id', 'Nabila Rahma', 'artist', 'art-nabila', true),
  ('staff-chika', 'chika@beautystudio.id', 'Chika Ayu', 'artist', 'art-chika', true)
on conflict (id) do update set
  email = excluded.email,
  full_name = excluded.full_name,
  role = excluded.role,
  artist_id = excluded.artist_id,
  is_active = excluded.is_active;

-- ============================================================
-- 6. Atomic Booking RPC (Advisory Lock + Full Interval Overlap)
-- ============================================================
create or replace function public.create_booking_atomic(
  p_id text,
  p_booking_code text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_service_id text,
  p_artist_id text,
  p_booking_date date,
  p_booking_time text,
  p_custom_design_url text default null,
  p_notes text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_service_price integer;
  v_service_dur integer;
  v_new_start integer;
  v_new_end integer;
  v_dp_amount integer;
  v_conflict boolean;
  v_inserted public.bookings;
begin
  -- Serialize concurrent bookings for the same artist + date
  perform pg_advisory_xact_lock(hashtext(p_artist_id || ':' || p_booking_date::text));

  select price, duration_minutes
    into v_service_price, v_service_dur
  from public.services
  where id = p_service_id;

  if not found then
    raise exception 'SERVICE_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_new_start := split_part(p_booking_time, ':', 1)::int * 60 + split_part(p_booking_time, ':', 2)::int;
  v_new_end := v_new_start + coalesce(v_service_dur, 60);

  -- Studio closes at 20:00 (1200 minutes)
  if v_new_end > 1200 then
    raise exception 'SLOT_CONFLICT' using errcode = 'P0001';
  end if;

  -- Check overlap against non-cancelled bookings using each booking's service duration
  select exists (
    select 1
    from public.bookings b
    left join public.services s on s.id = b.service_id
    where b.artist_id = p_artist_id
      and b.booking_date = p_booking_date
      and b.status <> 'cancelled'
      and (
        (split_part(b.booking_time, ':', 1)::int * 60 + split_part(b.booking_time, ':', 2)::int) < v_new_end
        and v_new_start < (
          split_part(b.booking_time, ':', 1)::int * 60
          + split_part(b.booking_time, ':', 2)::int
          + coalesce(s.duration_minutes, 60)
        )
      )
  ) into v_conflict;

  if v_conflict then
    raise exception 'SLOT_CONFLICT' using errcode = 'P0001';
  end if;

  -- Check overlap against blocked_slots (each blocked slot covers 60 minutes)
  select exists (
    select 1
    from public.blocked_slots bs
    where bs.date = p_booking_date
      and (bs.artist_id = 'all' or bs.artist_id = p_artist_id)
      and (
        (split_part(bs.time_slot, ':', 1)::int * 60 + split_part(bs.time_slot, ':', 2)::int) < v_new_end
        and v_new_start < (split_part(bs.time_slot, ':', 1)::int * 60 + split_part(bs.time_slot, ':', 2)::int + 60)
      )
  ) into v_conflict;

  if v_conflict then
    raise exception 'SLOT_CONFLICT' using errcode = 'P0001';
  end if;

  v_dp_amount := round(v_service_price * 0.4)::integer;

  insert into public.bookings (
    id, booking_code, customer_name, customer_phone, customer_email,
    service_id, artist_id, booking_date, booking_time,
    custom_design_url, status, total_price, dp_amount, notes
  ) values (
    p_id, p_booking_code, p_customer_name, p_customer_phone, p_customer_email,
    p_service_id, p_artist_id, p_booking_date, p_booking_time,
    p_custom_design_url, 'pending', v_service_price, v_dp_amount, p_notes
  )
  returning * into v_inserted;

  return v_inserted;
end;
$$;

-- ============================================================
-- PRODUCTION RLS LOCKDOWN (Uncomment when SUPABASE_SERVICE_ROLE_KEY is set)
-- Route Handlers use SUPABASE_SERVICE_ROLE_KEY (bypasses RLS safely on server).
-- Revoke direct anon write access so clients cannot mutate data via browser console:
--
-- drop policy if exists "Manage services policy" on public.services;
-- drop policy if exists "Public read bookings" on public.bookings;
-- drop policy if exists "Public insert bookings" on public.bookings;
-- drop policy if exists "Update bookings policy" on public.bookings;
-- drop policy if exists "Delete bookings policy" on public.bookings;
-- drop policy if exists "Manage blocked_slots policy" on public.blocked_slots;
-- drop policy if exists "Manage payments policy" on public.payments;
-- revoke insert, update, delete on table public.services from anon, authenticated;
-- revoke select, insert, update, delete on table public.bookings from anon, authenticated;
-- revoke insert, update, delete on table public.blocked_slots from anon, authenticated;
-- revoke select, insert, update, delete on table public.payments from anon, authenticated;
-- ============================================================
