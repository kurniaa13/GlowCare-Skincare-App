-- Perubahan katalog oleh admin (tambah, ubah, hapus). Jalankan sekali di SQL Editor.
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  deleted BOOLEAN NOT NULL DEFAULT false
);
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "semua user membaca" ON products FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin mengelola" ON products FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
