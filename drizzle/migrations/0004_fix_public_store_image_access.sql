CREATE OR REPLACE FUNCTION public.is_current_user_active()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM public.profiles p
       WHERE p.id = auth.uid()
         AND p.status = 'ativo'
     )
$$;
REVOKE ALL ON FUNCTION public.is_current_user_active() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_current_user_active() TO anon, authenticated;

DROP POLICY IF EXISTS "public reads published product media" ON storage.objects;
CREATE POLICY "public reads published product media" ON storage.objects
FOR SELECT TO anon, authenticated
USING (
  bucket_id = 'produtos'
  AND (
    (owner = (SELECT auth.uid()) AND public.is_current_user_active())
    OR EXISTS (
      SELECT 1
      FROM public.products p
      JOIN public.stores s ON s.id = p.store_id
      WHERE p.image_url = storage.objects.name
        AND p.is_active = true
        AND public.can_store_accept_orders(s.id)
    )
    OR EXISTS (
      SELECT 1
      FROM public.stores s
      WHERE s.logo_url = storage.objects.name
        AND public.can_store_accept_orders(s.id)
    )
  )
);