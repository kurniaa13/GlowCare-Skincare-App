-- Jalankan lebih dulu di Supabase SQL Editor untuk melihat schema, RLS, policy,
-- constraint, foreign key, dan trigger yang benar-benar aktif. Query ini read-only.

SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('orders', 'products', 'stock', 'reviews', 'missions')
ORDER BY table_name, ordinal_position;

SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('orders', 'products', 'stock', 'reviews', 'missions')
ORDER BY tablename, policyname;

SELECT c.relname AS table_name,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('orders', 'products', 'stock', 'reviews', 'missions')
ORDER BY c.relname;

SELECT t.relname AS table_name, con.conname, con.contype,
       pg_get_constraintdef(con.oid) AS definition, con.convalidated
FROM pg_constraint con
JOIN pg_class t ON t.oid = con.conrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
WHERE n.nspname = 'public'
  AND t.relname IN ('orders', 'products', 'stock', 'reviews', 'missions')
ORDER BY t.relname, con.conname;

SELECT event_object_table AS table_name, trigger_name, action_timing,
       event_manipulation, action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
  AND event_object_table IN ('orders', 'products', 'stock', 'reviews', 'missions')
ORDER BY event_object_table, trigger_name, event_manipulation;
