CREATE TABLE public.ggs_cms (
  key text PRIMARY KEY CHECK (key IN ('jadwal', 'diskon')),
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ggs_cms TO anon, authenticated;
GRANT ALL ON public.ggs_cms TO service_role;
ALTER TABLE public.ggs_cms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read ggs_cms" ON public.ggs_cms FOR SELECT TO anon, authenticated USING (key IN ('jadwal', 'diskon'));