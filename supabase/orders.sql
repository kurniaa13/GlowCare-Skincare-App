CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users,
  buyer TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL,
  payment TEXT NOT NULL, items JSONB NOT NULL, total INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('menunggu_pembayaran','menunggu_verifikasi','diproses','dikirim','selesai','dibatalkan')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION is_admin() RETURNS boolean LANGUAGE sql STABLE AS
$$ SELECT coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) $$;
CREATE POLICY "lihat" ON orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR is_admin());
CREATE POLICY "buat" ON orders FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND status = CASE WHEN payment = 'COD' THEN 'diproses' ELSE 'menunggu_pembayaran' END);
CREATE POLICY "ubah" ON orders FOR UPDATE TO authenticated USING (user_id = auth.uid() OR is_admin());
-- User hanya boleh mengubah status sesuai alur.
CREATE FUNCTION guard_order() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF is_admin() OR auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF (to_jsonb(NEW) - 'status') = (to_jsonb(OLD) - 'status') AND (OLD.status, NEW.status) IN
    (('menunggu_pembayaran','menunggu_verifikasi'), ('menunggu_pembayaran','dibatalkan'), ('dikirim','selesai'))
  THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Perubahan tidak diizinkan';
END $$;
CREATE TRIGGER guard_order BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION guard_order();
