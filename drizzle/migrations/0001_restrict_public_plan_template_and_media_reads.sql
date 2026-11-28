DROP POLICY IF EXISTS "anyone reads plans" ON public.plans;
CREATE POLICY "public reads active plans" ON public.plans
FOR SELECT TO anon, authenticated
USING (is_active = true);

DROP POLICY IF EXISTS "anyone reads platform templates" ON public.platform_templates;
CREATE POLICY "public reads active platform templates" ON public.platform_templates
FOR SELECT TO anon, authenticated
USING (is_active = true);

INSERT INTO public.platform_templates (template_id, is_active)
VALUES
  ('angola-market', true),
  ('minimal-store', true),
  ('fashion', true),
  ('dark-premium', true),
  ('promocao-express', true),
  ('tech-store', true),
  ('beauty', true),
  ('supermarket', true),
  ('restaurant', true),
  ('whatsapp-shop', true)
ON CONFLICT (template_id) DO NOTHING;

DROP POLICY IF EXISTS "public read produtos" ON storage.objects;
CREATE POLICY "public reads published product media" ON storage.objects
FOR SELECT TO anon, authenticated
USING (
  bucket_id = 'produtos'
  AND (
    owner = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.products AS p
      JOIN public.stores AS s ON s.id = p.store_id
      WHERE p.image_url = storage.objects.name
        AND p.is_active = true
        AND s.is_active = true
    )
    OR EXISTS (
      SELECT 1
      FROM public.stores AS s
      WHERE s.logo_url = storage.objects.name
        AND s.is_active = true
    )
  )
);