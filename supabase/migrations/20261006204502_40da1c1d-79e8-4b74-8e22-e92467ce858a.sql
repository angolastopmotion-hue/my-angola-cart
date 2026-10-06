CREATE OR REPLACE FUNCTION public.effective_plan(_user_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((
    SELECT CASE
      WHEN s.status = 'ativa' AND (s.current_period_end IS NULL OR s.current_period_end > now()) THEN s.plan_code
      WHEN s.status = 'trial' AND s.trial_ends_at IS NOT NULL AND s.trial_ends_at > now() THEN 'mensal'
      ELSE 'gratis'
    END
    FROM public.subscriptions s WHERE s.user_id = _user_id LIMIT 1
  ), 'gratis')
$$;
REVOKE EXECUTE ON FUNCTION public.effective_plan(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.effective_plan(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.enforce_product_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid; _plan text; _max integer; _count integer;
BEGIN
  SELECT owner_id INTO _owner FROM public.stores WHERE id = NEW.store_id;
  IF _owner IS NULL THEN RETURN NEW; END IF;
  _plan := public.effective_plan(_owner);
  SELECT max_products INTO _max FROM public.plans WHERE code = _plan;
  IF _max IS NULL THEN RETURN NEW; END IF;
  SELECT count(*) INTO _count FROM public.products WHERE store_id = NEW.store_id;
  IF _count >= _max THEN
    RAISE EXCEPTION 'LIMITE_PRODUTOS:%', _max USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.enforce_product_limit() FROM anon, public, authenticated;
DROP TRIGGER IF EXISTS products_enforce_limit ON public.products;
CREATE TRIGGER products_enforce_limit BEFORE INSERT ON public.products FOR EACH ROW EXECUTE FUNCTION public.enforce_product_limit();

CREATE OR REPLACE FUNCTION public.protect_profile_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Somente o administrador pode alterar o estado da conta.';
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.protect_profile_status() FROM anon, public, authenticated;
DROP TRIGGER IF EXISTS profiles_protect_status ON public.profiles;
CREATE TRIGGER profiles_protect_status BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_status();

DROP POLICY IF EXISTS "update own profile" ON public.profiles;
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.block_suspended_store_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.is_admin() THEN RETURN NEW; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.owner_id AND p.status <> 'ativo') THEN
    RAISE EXCEPTION 'Conta suspensa ou cancelada. Fale com o suporte.';
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.block_suspended_store_owner() FROM anon, public, authenticated;
DROP TRIGGER IF EXISTS stores_block_suspended ON public.stores;
CREATE TRIGGER stores_block_suspended BEFORE INSERT OR UPDATE ON public.stores FOR EACH ROW EXECUTE FUNCTION public.block_suspended_store_owner();

GRANT INSERT ON public.payments TO authenticated;
DROP POLICY IF EXISTS "users request own payment" ON public.payments;
CREATE POLICY "users request own payment" ON public.payments FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pendente' AND paid_at IS NULL);

DROP POLICY IF EXISTS "signed in read public settings" ON public.platform_settings;
CREATE POLICY "signed in read public settings" ON public.platform_settings FOR SELECT TO authenticated
  USING (key = 'publico');