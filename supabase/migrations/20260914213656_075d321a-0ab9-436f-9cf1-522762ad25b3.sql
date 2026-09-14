-- ============ 1. Funções de utilizador ============
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'vendedor');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin')
$$;

DROP POLICY IF EXISTS "users read own roles" ON public.user_roles;
CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "admins manage roles" ON public.user_roles;
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ 2. Perfis ============
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY,
  email text,
  full_name text,
  phone text,
  status text NOT NULL DEFAULT 'ativo',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read own profile or admin" ON public.profiles;
CREATE POLICY "read own profile or admin" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "insert own profile" ON public.profiles;
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS "update own profile" ON public.profiles;
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND status = 'ativo');
DROP POLICY IF EXISTS "admins update profiles" ON public.profiles;
CREATE POLICY "admins update profiles" ON public.profiles FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS profiles_touch ON public.profiles;
CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ 3. Planos ============
CREATE TABLE IF NOT EXISTS public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  price_kz numeric(12,2) NOT NULL DEFAULT 0,
  period text NOT NULL DEFAULT 'mensal',
  trial_days integer NOT NULL DEFAULT 0,
  max_products integer,
  max_orders integer,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.plans TO anon;
GRANT SELECT ON public.plans TO authenticated;
GRANT ALL ON public.plans TO service_role;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anyone reads plans" ON public.plans;
CREATE POLICY "anyone reads plans" ON public.plans FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admins manage plans" ON public.plans;
CREATE POLICY "admins manage plans" ON public.plans FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP TRIGGER IF EXISTS plans_touch ON public.plans;
CREATE TRIGGER plans_touch BEFORE UPDATE ON public.plans FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

INSERT INTO public.plans (code, name, price_kz, period, trial_days, max_products, max_orders, features, sort_order)
VALUES
  ('gratis', 'Grátis', 0, 'mensal', 0, 10, 30, '["1 loja","10 produtos","Pedidos pelo WhatsApp"]'::jsonb, 1),
  ('trial', 'Trial Profissional', 0, '14 dias', 14, NULL, NULL, '["Todos os recursos Pro durante 14 dias"]'::jsonb, 2),
  ('pro', 'Profissional', 4990, 'mensal', 14, NULL, NULL, '["Produtos ilimitados","10 templates","Personalização total","Horário, localização e mapa"]'::jsonb, 3)
ON CONFLICT (code) DO NOTHING;

-- ============ 4. Assinaturas ============
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan_code text NOT NULL DEFAULT 'gratis' REFERENCES public.plans(code),
  status text NOT NULL DEFAULT 'gratis',
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);
GRANT SELECT, INSERT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "read own subscription or admin" ON public.subscriptions;
CREATE POLICY "read own subscription or admin" ON public.subscriptions FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "create own free subscription" ON public.subscriptions;
CREATE POLICY "create own free subscription" ON public.subscriptions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND plan_code IN ('gratis','trial') AND status IN ('gratis','trial'));
DROP POLICY IF EXISTS "admins manage subscriptions" ON public.subscriptions;
CREATE POLICY "admins manage subscriptions" ON public.subscriptions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP TRIGGER IF EXISTS subscriptions_touch ON public.subscriptions;
CREATE TRIGGER subscriptions_touch BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ 5. Pagamentos ============
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  subscription_id uuid REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  plan_code text REFERENCES public.plans(code),
  amount_kz numeric(12,2) NOT NULL DEFAULT 0,
  method text NOT NULL DEFAULT 'transferencia',
  reference text,
  status text NOT NULL DEFAULT 'pendente',
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "read own payments or admin" ON public.payments;
CREATE POLICY "read own payments or admin" ON public.payments FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "admins manage payments" ON public.payments;
CREATE POLICY "admins manage payments" ON public.payments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP TRIGGER IF EXISTS payments_touch ON public.payments;
CREATE TRIGGER payments_touch BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ 6. Templates da plataforma ============
CREATE TABLE IF NOT EXISTS public.platform_templates (
  template_id text PRIMARY KEY,
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_templates TO anon;
GRANT SELECT ON public.platform_templates TO authenticated;
GRANT ALL ON public.platform_templates TO service_role;
ALTER TABLE public.platform_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anyone reads platform templates" ON public.platform_templates;
CREATE POLICY "anyone reads platform templates" ON public.platform_templates FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admins manage platform templates" ON public.platform_templates;
CREATE POLICY "admins manage platform templates" ON public.platform_templates FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP TRIGGER IF EXISTS platform_templates_touch ON public.platform_templates;
CREATE TRIGGER platform_templates_touch BEFORE UPDATE ON public.platform_templates FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ 7. Configurações da plataforma ============
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admins manage platform settings" ON public.platform_settings;
CREATE POLICY "admins manage platform settings" ON public.platform_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP TRIGGER IF EXISTS platform_settings_touch ON public.platform_settings;
CREATE TRIGGER platform_settings_touch BEFORE UPDATE ON public.platform_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ 8. Loja física: horário, localização e mapa ============
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS province text,
  ADD COLUMN IF NOT EXISTS map_url text,
  ADD COLUMN IF NOT EXISTS latitude numeric(9,6),
  ADD COLUMN IF NOT EXISTS longitude numeric(9,6),
  ADD COLUMN IF NOT EXISTS opening_hours jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS location_note text,
  ADD COLUMN IF NOT EXISTS show_location boolean NOT NULL DEFAULT true;

-- ============ 9. Acesso de administrador aos dados da plataforma ============
DROP POLICY IF EXISTS "admins manage all stores" ON public.stores;
CREATE POLICY "admins manage all stores" ON public.stores FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "admins view all products" ON public.products;
CREATE POLICY "admins view all products" ON public.products FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "admins view all orders" ON public.orders;
CREATE POLICY "admins view all orders" ON public.orders FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "admins view all customers" ON public.customers;
CREATE POLICY "admins view all customers" ON public.customers FOR SELECT TO authenticated USING (public.is_admin());