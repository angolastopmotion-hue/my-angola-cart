REVOKE ALL ON FUNCTION public.recalc_order_total() FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.register_customer_from_order() FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.touch_updated_at() FROM anon, authenticated, public;