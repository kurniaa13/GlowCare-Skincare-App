-- GlowSpa Care: multi-address delivery and private avatar storage.
-- Review and run manually in Supabase SQL Editor. This migration is additive.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'glowspa-avatars' AND public) THEN
    RAISE EXCEPTION 'glowspa-avatars already exists as a public bucket; inspect and make it private manually before applying this migration';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.delivery_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (length(trim(label)) BETWEEN 1 AND 40),
  recipient text NOT NULL CHECK (length(trim(recipient)) BETWEEN 1 AND 100),
  phone text NOT NULL CHECK (length(trim(phone)) BETWEEN 5 AND 30),
  address text NOT NULL CHECK (length(trim(address)) BETWEEN 5 AND 1000),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS delivery_addresses_user_idx
  ON public.delivery_addresses (user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS delivery_addresses_one_default_per_user
  ON public.delivery_addresses (user_id) WHERE is_default;

ALTER TABLE public.delivery_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_addresses FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS delivery_addresses_select_own ON public.delivery_addresses;
DROP POLICY IF EXISTS delivery_addresses_insert_own ON public.delivery_addresses;
DROP POLICY IF EXISTS delivery_addresses_update_own ON public.delivery_addresses;
DROP POLICY IF EXISTS delivery_addresses_delete_own ON public.delivery_addresses;
CREATE POLICY delivery_addresses_select_own ON public.delivery_addresses
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY delivery_addresses_insert_own ON public.delivery_addresses
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY delivery_addresses_update_own ON public.delivery_addresses
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY delivery_addresses_delete_own ON public.delivery_addresses
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.glowspa_set_default_delivery_address(address_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  owner_id uuid := auth.uid();
BEGIN
  IF owner_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF address_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.delivery_addresses a WHERE a.id = address_id AND a.user_id = owner_id
  ) THEN RAISE EXCEPTION 'Address not found'; END IF;
  UPDATE public.delivery_addresses SET is_default = false
    WHERE user_id = owner_id AND is_default;
  IF address_id IS NOT NULL THEN
    UPDATE public.delivery_addresses SET is_default = true
      WHERE id = address_id AND user_id = owner_id;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.glowspa_set_default_delivery_address(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.glowspa_set_default_delivery_address(uuid) TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_addresses TO authenticated;

-- Create the private bucket only when absent. If this bucket already exists,
-- inspect its settings first; this script deliberately does not alter it.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'glowspa-avatars') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES ('glowspa-avatars', 'glowspa-avatars', false, 5242880,
      ARRAY['image/jpeg', 'image/png', 'image/webp']);
  END IF;
END $$;

DROP POLICY IF EXISTS glowspa_avatar_read_own ON storage.objects;
DROP POLICY IF EXISTS glowspa_avatar_insert_own ON storage.objects;
DROP POLICY IF EXISTS glowspa_avatar_update_own ON storage.objects;
DROP POLICY IF EXISTS glowspa_avatar_delete_own ON storage.objects;
CREATE POLICY glowspa_avatar_read_own ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'glowspa-avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
CREATE POLICY glowspa_avatar_insert_own ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'glowspa-avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
CREATE POLICY glowspa_avatar_update_own ON storage.objects
  FOR UPDATE TO authenticated USING (
    bucket_id = 'glowspa-avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  ) WITH CHECK (
    bucket_id = 'glowspa-avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
CREATE POLICY glowspa_avatar_delete_own ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'glowspa-avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
