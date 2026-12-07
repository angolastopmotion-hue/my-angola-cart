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
  IF length(regexp_replace(coalesce(_customer_phone, ''), '[^0-9]', '', 'g')) < 10
     OR length(regexp_replace(coalesce(_customer_phone, ''), '[^0-9]', '', 'g')) > 13 THEN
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