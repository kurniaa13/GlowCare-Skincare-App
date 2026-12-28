-- Review hanya bisa ditulis setelah produk ada pada pesanan milik user yang berstatus selesai.
-- Status "selesai" mengikuti alur app/orders.tsx; migration ini tidak dijalankan otomatis.
-- Tidak menghapus atau mengubah review yang sudah ada. PK (product_id, user_id)
-- yang ada tetap mencegah lebih dari satu review per user untuk produk yang sama.

BEGIN;

CREATE OR REPLACE FUNCTION public.require_completed_purchase_for_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NEW.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Review harus dimiliki oleh akun yang sedang login.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.orders AS o
    WHERE o.user_id = auth.uid()
      AND o.status = 'selesai'
      AND EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE WHEN jsonb_typeof(o.items) = 'array' THEN o.items ELSE '[]'::jsonb END
        ) AS line(item)
        WHERE line.item ->> 'id' = NEW.product_id
      )
  ) THEN
    RAISE EXCEPTION 'Review hanya dapat dibuat setelah pembelian produk selesai.';
  END IF;

  RETURN NEW;
END
$function$;

DROP TRIGGER IF EXISTS reviews_require_completed_purchase ON public.reviews;
CREATE TRIGGER reviews_require_completed_purchase
  BEFORE INSERT OR UPDATE
  ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.require_completed_purchase_for_review();

COMMIT;
