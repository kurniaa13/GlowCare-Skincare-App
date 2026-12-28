
-- ============================================================
-- GlowSpa Care: Order & Stock Hardening Patch
-- Memperbaiki validasi pesanan dan sinkronisasi stok.
-- Tidak mengubah data, tabel, atau RLS policies.
-- ============================================================

BEGIN;

-- 1. PREFLIGHT
DO $preflight$
BEGIN
  IF to_regclass('public.orders') IS NULL
     OR to_regclass('public.products') IS NULL
     OR to_regclass('public.stock') IS NULL THEN
    RAISE EXCEPTION 'Tabel orders, products, atau stock tidak ditemukan.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'orders'
      AND column_name = 'items'
      AND data_type = 'jsonb'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'products'
      AND column_name = 'data'
      AND data_type = 'jsonb'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'products'
      AND column_name = 'deleted'
  ) THEN
    RAISE EXCEPTION 'Struktur kolom tidak sesuai. Patch dibatalkan.';
  END IF;
END
$preflight$;


-- 2. VALIDASI PESANAN SEBELUM INSERT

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
  item_qty numeric;
  available_stock integer;
  line_total numeric := 0;
BEGIN
  IF auth.uid() IS NULL
     OR NEW.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Pesanan harus dimiliki akun yang sedang login.';
  END IF;

  IF NEW.payment NOT IN ('QRIS', 'Transfer Bank', 'E-Wallet', 'COD') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak dikenal.';
  END IF;

  IF NEW.payment = 'COD' AND NEW.status <> 'diproses' THEN
    RAISE EXCEPTION 'Status awal pesanan COD tidak valid.';
  END IF;

  IF NEW.payment <> 'COD'
     AND NEW.status <> 'menunggu_pembayaran' THEN
    RAISE EXCEPTION 'Status awal pesanan tidak valid.';
  END IF;

  -- Pisahkan pemeriksaan tipe dan panjang array.
  IF jsonb_typeof(NEW.items) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Format item pesanan harus berupa array.';
  END IF;

  IF jsonb_array_length(NEW.items) = 0 THEN
    RAISE EXCEPTION 'Pesanan harus memiliki minimal satu item.';
  END IF;

  FOR item IN
    SELECT e.value
    FROM jsonb_array_elements(NEW.items) AS e(value)
  LOOP
    IF jsonb_typeof(item) IS DISTINCT FROM 'object'
       OR jsonb_typeof(item->'id') IS DISTINCT FROM 'string'
       OR coalesce(item->>'id', '') = '' THEN
      RAISE EXCEPTION 'Identitas item pesanan tidak valid.';
    END IF;

    IF jsonb_typeof(item->'price') IS DISTINCT FROM 'number'
       OR jsonb_typeof(item->'qty') IS DISTINCT FROM 'number' THEN
      RAISE EXCEPTION 'Harga atau jumlah item tidak valid.';
    END IF;

    item_qty := (item->>'qty')::numeric;
    item_price := (item->>'price')::numeric;

    IF item_qty <> trunc(item_qty)
       OR item_qty < 1
       OR item_qty > 2147483647
       OR item_price < 0 THEN
      RAISE EXCEPTION 'Harga atau jumlah item berada di luar batas.';
    END IF;

    SELECT p.data
    INTO product_data
    FROM public.products AS p
    WHERE p.id = item->>'id'
      AND p.deleted = false;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk % tidak tersedia.', item->>'id';
    END IF;

    IF jsonb_typeof(product_data) IS DISTINCT FROM 'object'
       OR product_data->'inventoryManaged'
          IS DISTINCT FROM 'true'::jsonb THEN
      RAISE EXCEPTION
        'Produk % belum dikelola stoknya oleh Admin.',
        item->>'id';
    END IF;

    IF jsonb_typeof(product_data->'price') IS DISTINCT FROM 'number' THEN
      RAISE EXCEPTION 'Harga produk % tidak valid.', item->>'id';
    END IF;

    expected_price := (product_data->>'price')::numeric;

    IF item_price IS DISTINCT FROM expected_price THEN
      RAISE EXCEPTION
        'Harga produk % berubah. Muat ulang keranjang.',
        item->>'id';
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

  -- Ongkir mengikuti checkout aplikasi: Rp15.000.
  IF NEW.total IS NULL
     OR NEW.total::numeric IS DISTINCT FROM line_total + 15000 THEN
    RAISE EXCEPTION 'Total pesanan tidak sesuai harga item dan ongkir.';
  END IF;

  RETURN NEW;
END
$function$;


-- 3. TRIGGER VALIDASI INSERT

DROP TRIGGER IF EXISTS validate_order_insert ON public.orders;

CREATE TRIGGER validate_order_insert
BEFORE INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.validate_order_insert();


-- 4. VALIDASI PERUBAHAN STATUS PESANAN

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
         OLD.status IN (
           'menunggu_pembayaran',
           'menunggu_verifikasi',
           'diproses'
         )
         AND NEW.status = 'dibatalkan'
       ) THEN
      RETURN NEW;
    END IF;
  ELSE
    IF OLD.user_id = auth.uid()
       AND (
         (
           OLD.status = 'menunggu_pembayaran'
           AND NEW.status IN ('menunggu_verifikasi', 'dibatalkan')
         )
         OR (
           OLD.status = 'dikirim'
           AND NEW.status = 'selesai'
         )
       ) THEN
      RETURN NEW;
    END IF;
  END IF;

  RAISE EXCEPTION 'Transisi status pesanan tidak diizinkan.';
END
$function$;


-- 5. TRIGGER STATUS

DROP TRIGGER IF EXISTS guard_order ON public.orders;

CREATE TRIGGER guard_order
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.guard_order();


-- 6. SINKRONISASI STOK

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
      SELECT e.value
      FROM jsonb_array_elements(NEW.items) AS e(value)
    LOOP
      item_qty := (item->>'qty')::integer;

      UPDATE public.stock
      SET qty = qty - item_qty
      WHERE id = item->>'id'
        AND qty >= item_qty;

      IF NOT FOUND THEN
        RAISE EXCEPTION
          'Stok produk % tidak tersedia atau tidak cukup.',
          item->>'id';
      END IF;
    END LOOP;

  ELSIF TG_OP = 'UPDATE'
    AND NEW.status = 'dibatalkan'
    AND OLD.status <> 'dibatalkan' THEN

    FOR item IN
      SELECT e.value
      FROM jsonb_array_elements(OLD.items) AS e(value)
    LOOP
      item_qty := (item->>'qty')::integer;

      UPDATE public.stock
      SET qty = qty + item_qty
      WHERE id = item->>'id';

      IF NOT FOUND THEN
        RAISE EXCEPTION
          'Stok produk % gagal dikembalikan.',
          item->>'id';
      END IF;
    END LOOP;

  END IF;

  RETURN NEW;
END
$function$;


-- 7. BATASI EKSEKUSI LANGSUNG FUNGSI TRIGGER

REVOKE ALL ON FUNCTION public.sync_stock()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.validate_order_insert()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.guard_order()
FROM PUBLIC, anon, authenticated;


-- 8. GABUNGKAN TRIGGER SINKRONISASI STOK

DROP TRIGGER IF EXISTS sync_stock ON public.orders;

CREATE TRIGGER sync_stock
AFTER INSERT OR UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.sync_stock();

COMMIT;
