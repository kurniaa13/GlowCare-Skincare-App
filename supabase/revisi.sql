-- Jalankan setelah orders.sql
CREATE TABLE stock (id TEXT PRIMARY KEY, qty INTEGER NOT NULL CHECK (qty >= 0));
ALTER TABLE stock ENABLE ROW LEVEL SECURITY;
CREATE POLICY "baca" ON stock FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin" ON stock FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

CREATE FUNCTION sync_stock() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i JSONB; q INTEGER;
BEGIN
  IF TG_OP = 'UPDATE' AND NOT (NEW.status = 'dibatalkan' AND OLD.status <> 'dibatalkan') THEN RETURN NEW; END IF;
  FOR i IN SELECT * FROM jsonb_array_elements(NEW.items) LOOP
    CONTINUE WHEN i->>'id' IS NULL;
    q := (i->>'qty')::int;
    IF TG_OP = 'UPDATE' THEN
      UPDATE stock SET qty = qty + q WHERE id = i->>'id';
    ELSE
      IF q < 1 THEN RAISE EXCEPTION 'Jumlah tidak valid'; END IF;
      INSERT INTO stock VALUES (i->>'id', (i->>'stock')::int) ON CONFLICT (id) DO NOTHING;
      UPDATE stock SET qty = qty - q WHERE id = i->>'id' AND qty >= q;
      IF NOT FOUND THEN RAISE EXCEPTION 'Stok % tidak cukup', i->>'name'; END IF;
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER sync_stock AFTER INSERT OR UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION sync_stock();

CREATE TABLE reviews (
  product_id TEXT NOT NULL,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 10 AND 300),
  PRIMARY KEY (product_id, user_id)
);
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "baca" ON reviews FOR SELECT TO authenticated USING (true);
CREATE POLICY "milik" ON reviews FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
