-- Site-wide settings table (including public section visibility toggles)
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'site_settings' AND policyname = 'Public can read site settings'
  ) THEN
    CREATE POLICY "Public can read site settings"
      ON public.site_settings FOR SELECT
      USING (true);
  END IF;
END $$;

INSERT INTO public.site_settings (key, value)
VALUES (
  'section_visibility',
  '{"issues": true, "podcasts": true, "documentaries": true, "topics": true, "about": true}'::jsonb
)
ON CONFLICT (key) DO NOTHING;
