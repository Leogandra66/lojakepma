CREATE OR REPLACE FUNCTION public.admin_update_b2b_order(
  _order_id UUID, _client_id UUID, _payment_term_id UUID, _notes TEXT, _items JSONB
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  _order public.b2b_orders; _client public.b2b_clients; _term public.b2b_payment_terms;
  _item JSONB; _product public.products; _quantity INTEGER; _unit_price NUMERIC;
  _total NUMERIC := 0; _state TEXT; _rate NUMERIC := 0;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN RAISE EXCEPTION 'Acesso administrativo necessário'; END IF;
  SELECT * INTO _order FROM public.b2b_orders WHERE id = _order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido não encontrado'; END IF;
  IF _order.status <> 'aguardando_aprovacao' THEN RAISE EXCEPTION 'Somente pedidos aguardando aprovação podem ser editados'; END IF;

  SELECT * INTO _client FROM public.b2b_clients WHERE id = _client_id AND rep_account_id = _order.rep_account_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Cliente inválido para este representante'; END IF;
  _state := upper(trim(coalesce(_client.address_state, '')));
  IF NOT (_state = ANY (ARRAY['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'])) THEN
    RAISE EXCEPTION 'Informe uma UF válida para o cliente';
  END IF;
  IF _state <> 'MG' THEN _rate := 0.14; END IF;

  SELECT * INTO _term FROM public.b2b_payment_terms WHERE id = _payment_term_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Condição de pagamento inválida'; END IF;
  IF _items IS NULL OR jsonb_typeof(_items) <> 'array' OR jsonb_array_length(_items) = 0 OR jsonb_array_length(_items) > 100 THEN
    RAISE EXCEPTION 'O pedido deve conter entre 1 e 100 produtos';
  END IF;
  IF _notes IS NOT NULL AND char_length(_notes) > 2000 THEN RAISE EXCEPTION 'Observações muito longas'; END IF;

  DELETE FROM public.b2b_order_items WHERE order_id = _order_id;
  FOR _item IN SELECT value FROM jsonb_array_elements(_items) LOOP
    BEGIN _quantity := (_item->>'quantity')::INTEGER;
    EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'Quantidade inválida'; END;
    IF _quantity IS NULL OR _quantity <= 0 OR _quantity > 10000 THEN RAISE EXCEPTION 'Quantidade inválida'; END IF;
    SELECT * INTO _product FROM public.products
    WHERE id = (_item->>'product_id')::UUID AND active = true
      AND lower(trim(coalesce(category, ''))) <> lower('Eletrônica') AND price_b2b IS NOT NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'Produto indisponível para venda B2B'; END IF;
    _unit_price := round(_product.price_b2b * (1 - _rate), 2);
    INSERT INTO public.b2b_order_items (order_id, product_id, product_name, product_code, quantity, unit_price, line_total)
    VALUES (_order_id, _product.id, _product.name, _product.bling_code, _quantity, _unit_price, _quantity * _unit_price);
    _total := _total + _quantity * _unit_price;
  END LOOP;

  UPDATE public.b2b_orders SET client_id = _client.id, payment_term_id = _term.id,
    payment_term_snapshot = _term.name || CASE WHEN coalesce(_term.description, '') <> '' THEN ' — ' || _term.description ELSE '' END,
    notes = nullif(trim(_notes), ''), total = _total, updated_at = now()
  WHERE id = _order_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_update_b2b_order(UUID, UUID, UUID, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_b2b_order(UUID, UUID, UUID, TEXT, JSONB) TO authenticated;