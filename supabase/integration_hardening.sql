
-- ============================================================
-- GlowSpa Care: Supabase Integration Hardening
-- Review before execution.
-- Does not delete existing table rows.
-- ============================================================

BEGIN;

-- 1. PREFLIGHT
DO $preflight$
BEGIN
  IF to_regclass('public.orders') IS NULL
     OR to_regclass('public.products') IS NULL
     OR to_regclass('public.stock') IS NULL
     OR to_regclass('public.reviews') IS NULL
     OR to_regclass('public.missions') IS NULL THEN
    RAISE EXCEPTION 'Migration dihentikan: tabel wajib tidak ditemukan.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'orders'
      AND policyname NOT IN ('lihat','buat','ubah')
  )
  OR EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'products'
      AND policyname NOT IN ('semua user membaca','admin mengelola')
  )
  OR EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'stock'
      AND policyname NOT IN ('baca','admin')
  )
  OR EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'reviews'
      AND policyname NOT IN (
        'baca','milik','buat review sendiri',
        'ubah review sendiri','hapus review sendiri'
      )
  )
  OR EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'missions'
      AND policyname NOT IN (
        'Operatives can view their own missions',
        'Operatives can insert their own missions',
        'Operatives can update their own missions',
        'Operatives can delete their own missions',
        'missions_select_owner','missions_insert_owner',
        'missions_update_owner','missions_delete_owner'
      )
  ) THEN
    RAISE EXCEPTION 'Ada policy tambahan yang belum diaudit.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='products'
      AND column_name='deteled'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='products'
      AND column_name='deleted'
  ) THEN
    RAISE EXCEPTION 'products memiliki deteled dan deleted sekaligus.';
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='products'
      AND column_name='deteled'
  ) THEN
    ALTER TABLE public.products RENAME COLUMN deteled TO deleted;
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='products'
      AND column_name='deleted'
  ) THEN
    ALTER TABLE public.products
      ADD COLUMN deleted boolean NOT NULL DEFAULT false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='missions'
      AND column_name='tittle'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='missions'
      AND column_name='title'
  ) THEN
    RAISE EXCEPTION 'missions memiliki tittle dan title sekaligus.';
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='missions'
      AND column_name='tittle'
  ) THEN
    ALTER TABLE public.missions RENAME COLUMN tittle TO title;
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='missions'
      AND column_name='title'
  ) THEN
    RAISE EXCEPTION 'Kolom missions.title tidak ditemukan.';
  END IF;
END
$preflight$;

UPDATE public.products
SET deleted = false
WHERE deleted IS NULL;

ALTER TABLE public.products
  ALTER COLUMN deleted SET DEFAULT false,
  ALTER COLUMN deleted SET NOT NULL;

-- 2. ADMIN HELPER

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
  SELECT coalesce(
    auth.jwt() -> 'app_metadata' ->> 'role' = 'admin',
    false
  );
$function$;

-- 3. ORDERS POLICIES

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lihat" ON public.orders;
DROP POLICY IF EXISTS "buat" ON public.orders;
DROP POLICY IF EXISTS "ubah" ON public.orders;

CREATE POLICY "lihat"
ON public.orders
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "buat"
ON public.orders
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND payment IN ('QRIS','Transfer Bank','E-Wallet','COD')
  AND status = CASE
    WHEN payment = 'COD' THEN 'diproses'
    ELSE 'menunggu_pembayaran'
  END
);

CREATE POLICY "ubah"
ON public.orders
FOR UPDATE TO authenticated
USING (user_id = auth.uid() OR public.is_admin())
WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 4. VALIDATE ORDER INSERT

CREATE OR REPLACE FUNCTION public.validate_order_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  item jsonb;
  product_data jsonb;
  expected_price numeric;
  item_price numeric;
  item_qty integer;
  available_stock integer;
  line_total numeric := 0;
BEGIN
  IF auth.uid() IS NULL
     OR NEW.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Pesanan harus dimiliki akun yang sedang login.';
  END IF;

  IF NEW.payment NOT IN ('QRIS','Transfer Bank','E-Wallet','COD') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak dikenal.';
  END IF;

  IF NEW.status IS DISTINCT FROM CASE
    WHEN NEW.payment = 'COD' THEN 'diproses'
    ELSE 'menunggu_pembayaran'
  END THEN
    RAISE EXCEPTION 'Status awal pesanan tidak valid.';
  END IF;

  IF jsonb_typeof(NEW.items) IS DISTINCT FROM 'array'
     OR jsonb_array_length(NEW.items) = 0 THEN
    RAISE EXCEPTION 'Pesanan harus memiliki minimal satu item.';
  END IF;

  FOR item IN
    SELECT value FROM jsonb_array_elements(NEW.items)
  LOOP
    IF jsonb_typeof(item) IS DISTINCT FROM 'object'
       OR coalesce(item->>'id','') = ''
       OR jsonb_typeof(item->'price') IS DISTINCT FROM 'number'
       OR jsonb_typeof(item->'qty') IS DISTINCT FROM 'number'
       OR (item->>'qty')::numeric <> trunc((item->>'qty')::numeric)
       OR (item->>'qty')::numeric < 1
       OR (item->>'qty')::numeric > 2147483647
       OR (item->>'price')::numeric < 0 THEN
      RAISE EXCEPTION 'Detail item pesanan tidak valid.';
    END IF;

    item_qty := (item->>'qty')::integer;
    item_price := (item->>'price')::numeric;

    SELECT p.data
    INTO product_data
    FROM public.products AS p
    WHERE p.id = item->>'id'
      AND p.deleted = false;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk % tidak tersedia.', item->>'id';
    END IF;

    IF jsonb_typeof(product_data->'inventoryManaged') IS DISTINCT FROM 'boolean'
       OR product_data->'inventoryManaged' IS DISTINCT FROM 'true'::jsonb THEN
      RAISE EXCEPTION 'Produk % belum dikelola stoknya oleh Admin.', item->>'id';
    END IF;

    IF jsonb_typeof(product_data->'price') IS DISTINCT FROM 'number' THEN
      RAISE EXCEPTION 'Harga produk % tidak valid.', item->>'id';
    END IF;

    expected_price := (product_data->>'price')::numeric;

    IF item_price IS DISTINCT FROM expected_price THEN
      RAISE EXCEPTION 'Harga produk % berubah. Muat ulang keranjang.', item->>'id';
    END IF;

    SELECT s.qty
    INTO available_stock
    FROM public.stock AS s
    WHERE s.id = item->>'id';

    IF NOT FOUND OR available_stock < item_qty THEN
      RAISE EXCEPTION 'Stok produk % tidak cukup.', item->>'id';
    END IF;

    line_total := line_total + item_price * item_qty;
  END LOOP;

  IF NEW.total IS NULL
     OR NEW.total::numeric IS DISTINCT FROM line_total + 15000 THEN
    RAISE EXCEPTION 'Total pesanan tidak sesuai harga item dan ongkir.';
  END IF;

  RETURN NEW;
END
$function$;

DROP TRIGGER IF EXISTS validate_order_insert ON public.orders;

CREATE TRIGGER validate_order_insert
BEFORE INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.validate_order_insert();

-- 5. ORDER STATUS GUARD

CREATE OR REPLACE FUNCTION public.guard_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sesi pengguna tidak valid.';
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR (to_jsonb(NEW) - 'status')
        IS DISTINCT FROM (to_jsonb(OLD) - 'status') THEN
    RAISE EXCEPTION 'Detail transaksi tidak dapat diubah.';
  END IF;

  IF public.is_admin() THEN
    IF (OLD.status = 'menunggu_verifikasi' AND NEW.status = 'diproses')
       OR (OLD.status = 'diproses' AND NEW.status = 'dikirim')
       OR (
         OLD.status IN ('menunggu_pembayaran','menunggu_verifikasi','diproses')
         AND NEW.status = 'dibatalkan'
       ) THEN
      RETURN NEW;
    END IF;
  ELSE
    IF OLD.user_id = auth.uid()
       AND (
         (OLD.status = 'menunggu_pembayaran'
          AND NEW.status IN ('menunggu_verifikasi','dibatalkan'))
         OR
         (OLD.status = 'dikirim' AND NEW.status = 'selesai')
       ) THEN
      RETURN NEW;
    END IF;
  END IF;

  RAISE EXCEPTION 'Transisi status pesanan tidak diizinkan.';
END
$function$;

DROP TRIGGER IF EXISTS guard_order ON public.orders;

CREATE TRIGGER guard_order
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.guard_order();

-- 6. STOCK SYNCHRONIZATION
-- SECURITY DEFINER owner remains postgres.
-- Search path is pg_catalog; table references are schema-qualified.

CREATE OR REPLACE FUNCTION public.sync_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  item jsonb;
  item_qty integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    FOR item IN
      SELECT value FROM jsonb_array_elements(NEW.items)
    LOOP
      item_qty := (item->>'qty')::integer;

      UPDATE public.stock
      SET qty = qty - item_qty
      WHERE id = item->>'id'
        AND qty >= item_qty;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Stok produk % tidak tersedia atau tidak cukup.',
          item->>'id';
      END IF;
    END LOOP;

  ELSIF TG_OP = 'UPDATE'
    AND NEW.status = 'dibatalkan'
    AND OLD.status <> 'dibatalkan' THEN

    FOR item IN
      SELECT value FROM jsonb_array_elements(OLD.items)
    LOOP
      item_qty := (item->>'qty')::integer;

      UPDATE public.stock
      SET qty = qty + item_qty
      WHERE id = item->>'id';

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Stok produk % gagal dikembalikan.',
          item->>'id';
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END
$function$;

REVOKE ALL ON FUNCTION public.sync_stock()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS sync_stock ON public.orders;

CREATE TRIGGER sync_stock
AFTER INSERT OR UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.sync_stock();

-- 7. PRODUCTS POLICIES

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "semua user membaca" ON public.products;
DROP POLICY IF EXISTS "admin mengelola" ON public.products;

CREATE POLICY "semua user membaca"
ON public.products
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "admin mengelola"
ON public.products
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 8. STOCK POLICIES

ALTER TABLE public.stock ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "baca" ON public.stock;
DROP POLICY IF EXISTS "admin" ON public.stock;

CREATE POLICY "baca"
ON public.stock
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "admin"
ON public.stock
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 9. REVIEWS POLICIES

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "baca" ON public.reviews;
DROP POLICY IF EXISTS "milik" ON public.reviews;
DROP POLICY IF EXISTS "buat review sendiri" ON public.reviews;
DROP POLICY IF EXISTS "ubah review sendiri" ON public.reviews;
DROP POLICY IF EXISTS "hapus review sendiri" ON public.reviews;

CREATE POLICY "baca"
ON public.reviews
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "buat review sendiri"
ON public.reviews
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "ubah review sendiri"
ON public.reviews
FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "hapus review sendiri"
ON public.reviews
FOR DELETE TO authenticated
USING (user_id = auth.uid());

-- 10. MISSIONS POLICIES

ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Operatives can view their own missions" ON public.missions;
DROP POLICY IF EXISTS "Operatives can insert their own missions" ON public.missions;
DROP POLICY IF EXISTS "Operatives can update their own missions" ON public.missions;
DROP POLICY IF EXISTS "Operatives can delete their own missions" ON public.missions;

DROP POLICY IF EXISTS "missions_select_owner" ON public.missions;
DROP POLICY IF EXISTS "missions_insert_owner" ON public.missions;
DROP POLICY IF EXISTS "missions_update_owner" ON public.missions;
DROP POLICY IF EXISTS "missions_delete_owner" ON public.missions;

CREATE POLICY "missions_select_owner"
ON public.missions
FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "missions_insert_owner"
ON public.missions
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "missions_update_owner"
ON public.missions
FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "missions_delete_owner"
ON public.missions
FOR DELETE TO authenticated
USING (user_id = auth.uid());

-- 11. INDEXES

CREATE INDEX IF NOT EXISTS orders_user_created_at_idx
ON public.orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS missions_user_created_at_idx
ON public.missions (user_id, created_at DESC);

COMMIT;
