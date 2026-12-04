CREATE TABLE public.ggs_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  studio text NOT NULL CHECK (studio IN ('pria','wanita')),
  customer text NOT NULL DEFAULT '',
  staff_id text NOT NULL DEFAULT '',
  items jsonb NOT NULL,
  total integer NOT NULL CHECK (total >= 0),
  paid integer NOT NULL CHECK (paid >= 0),
  payment text NOT NULL CHECK (payment IN ('tunai','qris','transfer')),
  note text NOT NULL DEFAULT ''
);
GRANT ALL ON public.ggs_sales TO service_role;
ALTER TABLE public.ggs_sales ENABLE ROW LEVEL SECURITY;
CREATE INDEX ggs_sales_created_at_idx ON public.ggs_sales (created_at DESC);
COMMENT ON TABLE public.ggs_sales IS 'GGS cashier transactions; reached only by server code after the GGS admin session check (no policies on purpose).';