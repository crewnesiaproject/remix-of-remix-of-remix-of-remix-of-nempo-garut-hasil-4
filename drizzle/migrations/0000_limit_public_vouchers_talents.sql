DROP POLICY "Public can read vouchers" ON public.vouchers;
CREATE POLICY "Public can read active vouchers" ON public.vouchers FOR SELECT TO anon, authenticated USING (active IS TRUE);
DROP POLICY "Public can read talents" ON public.talents;
CREATE POLICY "Public can read active talents" ON public.talents FOR SELECT TO anon, authenticated USING (active IS TRUE);