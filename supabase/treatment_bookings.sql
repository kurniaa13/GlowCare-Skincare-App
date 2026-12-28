-- Jalankan sekali di Supabase SQL Editor. Hanya menambah tabel baru.
create table if not exists public.treatment_bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_name text not null,
  treatment text not null,
  booking_date date not null,
  booking_time text not null,
  status text not null default 'menunggu' check (status in ('menunggu','dikonfirmasi','selesai','dibatalkan')),
  created_at timestamptz not null default now()
);
-- Satu jadwal hanya bisa dipesan satu orang.
create unique index if not exists treatment_slot_unique on public.treatment_bookings (treatment, booking_date, booking_time) where status <> 'dibatalkan';
alter table public.treatment_bookings enable row level security;
drop policy if exists booking_select on public.treatment_bookings;
create policy booking_select on public.treatment_bookings for select to authenticated using (auth.uid() = user_id or public.is_admin());
drop policy if exists booking_insert on public.treatment_bookings;
create policy booking_insert on public.treatment_bookings for insert to authenticated with check (auth.uid() = user_id and status = 'menunggu' and booking_date >= current_date);
drop policy if exists booking_update on public.treatment_bookings;
create policy booking_update on public.treatment_bookings for update to authenticated using (auth.uid() = user_id or public.is_admin()) with check (public.is_admin() or (auth.uid() = user_id and status = 'dibatalkan'));
grant select, insert, update on public.treatment_bookings to authenticated;
