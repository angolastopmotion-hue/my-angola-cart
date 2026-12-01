CREATE OR REPLACE FUNCTION public.is_active_user(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = _user_id AND p.status = 'ativo'
  )
$$;
REVOKE ALL ON FUNCTION public.is_active_user(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_user(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_store_accept_orders(_store_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stores s
    JOIN public.profiles p ON p.id = s.owner_id
    WHERE s.id = _store_id AND s.is_active = true AND p.status = 'ativo'
  )
$$;
REVOKE ALL ON FUNCTION public.can_store_accept_orders(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_store_accept_orders(uuid) TO anon, authenticated;

UPDATE public.plans
SET name = 'Grátis', price_kz = 0, period = 'para sempre', trial_days = 0,
    max_products = 2, max_orders = NULL,
    features = '["Até 2 produtos", "2 modelos de loja", "Pedidos pelo WhatsApp", "Link da loja"]'::jsonb,
    is_active = true, sort_order = 1
WHERE code = 'gratis';

UPDATE public.plans
SET name = 'Semanal', price_kz = 10.90, period = 'semana', trial_days = 0,
    max_products = 100, max_orders = NULL,
    features = '["Até 100 produtos", "Todos os 10 modelos", "Personalização de cores, fontes e banner", "Horário, localização e mapa", "Logo da sua marca"]'::jsonb,
    is_active = true, sort_order = 2
WHERE code = 'semanal';

UPDATE public.plans
SET name = 'Mensal', price_kz = 50.90, period = 'mês', trial_days = 0,
    max_products = NULL, max_orders = NULL,
    features = '["Produtos ilimitados", "Todos os 10 modelos", "Personalização completa", "Vídeo do YouTube nos produtos", "Botão de pagamento externo", "Horário, localização e mapa", "Sem a marca VendaZap no rodapé"]'::jsonb,
    is_active = true, sort_order = 3
WHERE code = 'mensal';

UPDATE public.plans
SET name = 'Anual', price_kz = 400.00, period = 'ano', trial_days = 0,
    max_products = NULL, max_orders = NULL,
    features = '["Produtos ilimitados", "Todos os 10 modelos", "Personalização completa", "Vídeo do YouTube nos produtos", "Botão de pagamento externo", "Horário, localização e mapa", "Sem a marca VendaZap no rodapé", "Suporte prioritário"]'::jsonb,
    is_active = true, sort_order = 4
WHERE code = 'anual';

UPDATE public.plans SET is_active = false, trial_days = 0 WHERE code IN ('trial', 'pro');
UPDATE public.plans SET trial_days = 0 WHERE code IN ('gratis', 'semanal', 'mensal', 'anual');
UPDATE public.subscriptions
SET plan_code = 'gratis', status = 'gratis', trial_ends_at = NULL, current_period_end = NULL
WHERE plan_code = 'trial' OR status = 'trial';

CREATE OR REPLACE FUNCTION public.effective_plan(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE((
    SELECT CASE
      WHEN status = 'ativa'
       AND (current_period_end IS NULL OR current_period_end > now())
       AND plan_code IN ('semanal', 'mensal', 'anual')
      THEN plan_code
      ELSE 'gratis'
    END
    FROM public.subscriptions
    WHERE user_id = _user_id
    LIMIT 1
  ), 'gratis')
$$;
REVOKE ALL ON FUNCTION public.effective_plan(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.enforce_initial_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF TG_OP <> 'INSERT' THEN
      RAISE EXCEPTION 'Somente a administração pode alterar assinaturas.';
    END IF;
    IF NEW.user_id <> auth.uid() THEN
      RAISE EXCEPTION 'Só é possível criar a própria assinatura gratuita.';
    END IF;
    NEW.plan_code := 'gratis';
    NEW.status := 'gratis';
    NEW.trial_ends_at := NULL;
    NEW.current_period_end := NULL;
  END IF;
  RETURN NEW;
END
$$;

DROP POLICY IF EXISTS "create own free subscription" ON public.subscriptions;
CREATE POLICY "create own free subscription" ON public.subscriptions
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND plan_code = 'gratis' AND status = 'gratis');

DROP POLICY IF EXISTS "public can view active stores" ON public.stores;
CREATE POLICY "public can view active stores" ON public.stores
FOR SELECT TO anon, authenticated
USING (public.can_store_accept_orders(id));
DROP POLICY IF EXISTS "owners manage own store" ON public.stores;
CREATE POLICY "owners manage own store" ON public.stores
FOR ALL TO authenticated
USING (owner_id = auth.uid() AND public.is_active_user(auth.uid()))
WITH CHECK (owner_id = auth.uid() AND public.is_active_user(auth.uid()));

DROP POLICY IF EXISTS "owners manage own products" ON public.products;
CREATE POLICY "owners manage own products" ON public.products
FOR ALL TO authenticated
USING (
  public.is_active_user(auth.uid())
  AND EXISTS (SELECT 1 FROM public.stores s WHERE s.id = products.store_id AND s.owner_id = auth.uid())
)
WITH CHECK (
  public.is_active_user(auth.uid())
  AND EXISTS (SELECT 1 FROM public.stores s WHERE s.id = products.store_id AND s.owner_id = auth.uid())
);
DROP POLICY IF EXISTS "public can view active products" ON public.products;
CREATE POLICY "public can view active products" ON public.products
FOR SELECT TO anon, authenticated
USING (is_active = true AND public.can_store_accept_orders(store_id));

DROP POLICY IF EXISTS "owners manage own customers" ON public.customers;
CREATE POLICY "owners manage own customers" ON public.customers
FOR ALL TO authenticated
USING (
  public.is_active_user(auth.uid())
  AND EXISTS (SELECT 1 FROM public.stores s WHERE s.id = customers.store_id AND s.owner_id = auth.uid())
)
WITH CHECK (
  public.is_active_user(auth.uid())
  AND EXISTS (SELECT 1 FROM public.stores s WHERE s.id = customers.store_id AND s.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "owners manage own orders" ON public.orders;
CREATE POLICY "owners manage own orders" ON public.orders
FOR ALL TO authenticated
USING (
  public.is_active_user(auth.uid())
  AND EXISTS (SELECT 1 FROM public.stores s WHERE s.id = orders.store_id AND s.owner_id = auth.uid())
)
WITH CHECK (
  public.is_active_user(auth.uid())
  AND EXISTS (SELECT 1 FROM public.stores s WHERE s.id = orders.store_id AND s.owner_id = auth.uid())
);
DROP POLICY IF EXISTS "public can place orders" ON public.orders;
REVOKE INSERT ON public.orders FROM anon, authenticated;

DROP POLICY IF EXISTS "owners view own order items" ON public.order_items;
CREATE POLICY "owners view own order items" ON public.order_items
FOR SELECT TO authenticated
USING (
  public.is_active_user(auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.orders o
    JOIN public.stores s ON s.id = o.store_id
    WHERE o.id = order_items.order_id AND s.owner_id = auth.uid()
  )
);
DROP POLICY IF EXISTS "public can add items to new orders" ON public.order_items;
REVOKE INSERT, UPDATE, DELETE ON public.order_items FROM anon, authenticated;
GRANT SELECT ON public.order_items TO authenticated;

CREATE OR REPLACE FUNCTION public.set_order_item_price()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_store_id uuid;
  v_product public.products%ROWTYPE;
BEGIN
  IF NEW.product_id IS NULL OR NEW.quantity < 1 THEN
    RAISE EXCEPTION 'Produto ou quantidade inválida.';
  END IF;
  SELECT o.store_id INTO v_store_id
  FROM public.orders o
  WHERE o.id = NEW.order_id AND o.status = 'novo'
    AND public.can_store_accept_orders(o.store_id);
  IF v_store_id IS NULL THEN
    RAISE EXCEPTION 'Pedido indisponível.';
  END IF;
  SELECT * INTO v_product
  FROM public.products p
  WHERE p.id = NEW.product_id AND p.store_id = v_store_id AND p.is_active = true
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produto indisponível.';
  END IF;
  IF NEW.quantity > v_product.stock THEN
    RAISE EXCEPTION 'Estoque insuficiente para %.', v_product.name;
  END IF;
  NEW.product_name := v_product.name;
  NEW.unit_price_kz := CASE
    WHEN v_product.promo_price_kz IS NOT NULL
      AND v_product.promo_price_kz > 0
      AND v_product.promo_price_kz < v_product.price_kz
    THEN v_product.promo_price_kz
    ELSE v_product.price_kz
  END;
  RETURN NEW;
END
$$;
REVOKE ALL ON FUNCTION public.set_order_item_price() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS order_items_set_server_price ON public.order_items;
CREATE TRIGGER order_items_set_server_price
BEFORE INSERT ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.set_order_item_price();

CREATE OR REPLACE FUNCTION public.register_customer_from_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.customers (store_id, name, phone, orders_count)
  VALUES (NEW.store_id, NEW.customer_name, NEW.customer_phone, 1)
  ON CONFLICT (store_id, phone) DO UPDATE
    SET orders_count = public.customers.orders_count + 1;
  RETURN NEW;
END
$$;
REVOKE ALL ON FUNCTION public.register_customer_from_order() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_public_order(
  _slug text,
  _customer_name text,
  _customer_phone text,
  _address text,
  _notes text,
  _items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_store_id uuid;
  v_order_id uuid;
  v_order_number bigint;
  v_total numeric(14,2);
  v_product_id uuid;
  v_quantity integer;
  v_product public.products%ROWTYPE;
  v_item jsonb;
  v_result_items jsonb;
BEGIN
  IF length(trim(coalesce(_customer_name, ''))) < 2 OR length(trim(_customer_name)) > 100 THEN
    RAISE EXCEPTION 'Informe um nome válido.';
  END IF;
  IF length(regexp_replace(coalesce(_customer_phone, ''), '\\D', '', 'g')) < 10
     OR length(regexp_replace(coalesce(_customer_phone, ''), '\\D', '', 'g')) > 13 THEN
    RAISE EXCEPTION 'Informe um telefone válido.';
  END IF;
  IF length(coalesce(_address, '')) > 300 OR length(coalesce(_notes, '')) > 500 THEN
    RAISE EXCEPTION 'O endereço ou observação ultrapassa o limite permitido.';
  END IF;
  IF jsonb_typeof(_items) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Lista de produtos inválida.';
  END IF;
  IF jsonb_array_length(_items) < 1 OR jsonb_array_length(_items) > 30 THEN
    RAISE EXCEPTION 'O pedido deve conter de 1 a 30 produtos.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(_items) AS line(value)
    GROUP BY line.value ->> 'productId'
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cada produto só pode aparecer uma vez no pedido.';
  END IF;
  SELECT s.id INTO v_store_id
  FROM public.stores s
  WHERE s.slug = trim(_slug) AND public.can_store_accept_orders(s.id);
  IF v_store_id IS NULL THEN
    RAISE EXCEPTION 'Esta loja não está disponível para pedidos.';
  END IF;
  INSERT INTO public.orders (store_id, customer_name, customer_phone, address, notes, status)
  VALUES (v_store_id, trim(_customer_name), trim(_customer_phone),
          nullif(trim(coalesce(_address, '')), ''),
          nullif(trim(coalesce(_notes, '')), ''), 'novo')
  RETURNING id, order_number INTO v_order_id, v_order_number;
  FOR v_item IN SELECT value FROM jsonb_array_elements(_items) AS line(value) LOOP
    BEGIN
      v_product_id := (v_item ->> 'productId')::uuid;
      v_quantity := (v_item ->> 'quantity')::integer;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Um produto do pedido está inválido.';
    END;
    IF v_quantity IS NULL OR v_quantity < 1 THEN
      RAISE EXCEPTION 'A quantidade de cada produto deve ser maior que zero.';
    END IF;
    SELECT * INTO v_product
    FROM public.products p
    WHERE p.id = v_product_id AND p.store_id = v_store_id AND p.is_active = true
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Um produto do pedido não está disponível.';
    END IF;
    IF v_quantity > v_product.stock THEN
      RAISE EXCEPTION 'Estoque insuficiente para %.', v_product.name;
    END IF;
    INSERT INTO public.order_items (order_id, product_id, product_name, unit_price_kz, quantity)
    VALUES (v_order_id, v_product.id, v_product.name,
      CASE WHEN v_product.promo_price_kz IS NOT NULL
                  AND v_product.promo_price_kz > 0
                  AND v_product.promo_price_kz < v_product.price_kz
           THEN v_product.promo_price_kz ELSE v_product.price_kz END,
      v_quantity);
  END LOOP;
  SELECT o.total_kz INTO v_total FROM public.orders o WHERE o.id = v_order_id;
  SELECT COALESCE(
    jsonb_agg(jsonb_build_object('name', oi.product_name, 'unitPrice', oi.unit_price_kz, 'quantity', oi.quantity) ORDER BY oi.id),
    '[]'::jsonb
  ) INTO v_result_items
  FROM public.order_items oi WHERE oi.order_id = v_order_id;
  RETURN jsonb_build_object('id', v_order_id, 'order_number', v_order_number, 'total_kz', v_total, 'items', v_result_items);
END
$$;
REVOKE ALL ON FUNCTION public.create_public_order(text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_public_order(text, text, text, text, text, jsonb) TO anon, authenticated;

DROP POLICY IF EXISTS "public reads published product media" ON storage.objects;
CREATE POLICY "public reads published product media" ON storage.objects
FOR SELECT TO anon, authenticated
USING (
  bucket_id = 'produtos'
  AND (
    (owner = (SELECT auth.uid()) AND public.is_active_user(auth.uid()))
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
DROP POLICY IF EXISTS "auth upload produtos" ON storage.objects;
CREATE POLICY "auth upload produtos" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'produtos' AND owner = auth.uid() AND public.is_active_user(auth.uid()));
DROP POLICY IF EXISTS "auth update own produtos" ON storage.objects;
CREATE POLICY "auth update own produtos" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'produtos' AND owner = auth.uid() AND public.is_active_user(auth.uid()))
WITH CHECK (bucket_id = 'produtos' AND owner = auth.uid() AND public.is_active_user(auth.uid()));
DROP POLICY IF EXISTS "auth delete own produtos" ON storage.objects;
CREATE POLICY "auth delete own produtos" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'produtos' AND owner = auth.uid() AND public.is_active_user(auth.uid()));