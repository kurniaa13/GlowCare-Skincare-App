-- Jalankan di Supabase > SQL Editor. Ganti emailnya, lalu login ulang di aplikasi.
UPDATE auth.users
SET raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'::jsonb
WHERE email = 'admin@email.com';
