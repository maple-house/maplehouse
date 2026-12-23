export const ordersRules = `
CREATE OR REPLACE FUNCTION orders_rules() RETURNS trigger LANGUAGE plpgsql AS $$
-- earnings_paise is generated, so it reads as NULL in NEW here.
DECLARE ch text[] := array_remove(changed_cols(to_jsonb(OLD), to_jsonb(NEW)), 'earnings_paise');
BEGIN
    IF inside() AND ch <@ ARRAY['status', 'earnings_status'] THEN RETURN NEW; END IF;
    IF NOT (ch = ARRAY['earnings_status'] AND OLD.earnings_status = 'provisional' AND NEW.earnings_status = 'locked') THEN
        PERFORM fail('no_edits', 'Orders cannot be edited');
    END IF;
    PERFORM need_admin();
    IF OLD.direct_id IS NOT NULL THEN PERFORM fail('no_earnings', 'Direct sales have no earnings'); END IF;
    IF EXISTS (SELECT 1 FROM order_lines WHERE order_id = OLD.id
               AND (delivered_qty < qty OR replacing_qty > 0 OR app_now() < last_delivered_at + return_days * interval '1 day'))
       OR EXISTS (SELECT 1 FROM refunds r JOIN order_lines l ON l.id = r.order_line_id
                  WHERE l.order_id = OLD.id AND r.status = 'scheduled')
       OR EXISTS (SELECT 1 FROM order_change_requests WHERE order_id = OLD.id AND status = 'open') THEN
        PERFORM fail('not_lockable', 'Earnings lock after full delivery and the return window, with nothing open');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION change_request_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ord orders;
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT * INTO ord FROM orders WHERE id = NEW.order_id;
        IF ord.partner_id IS NULL THEN PERFORM need_admin(); ELSE PERFORM need_owner(ord.partner_id); END IF;
        IF NEW.status <> 'open' THEN PERFORM fail('open_first', 'A request starts open'); END IF;
        IF ord.status <> 'confirmed' THEN PERFORM fail('dispatched', 'Changes can be asked only before dispatch'); END IF;
        NEW.requested_by := coalesce(actor(), NEW.requested_by);
        RETURN NEW;
    END IF;
    PERFORM need_admin();
    IF OLD.status <> 'open' OR NEW.status NOT IN ('approved', 'rejected')
       OR NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['status'] THEN
        PERFORM fail('decided', 'An Admin approves or rejects an open request, once');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION dispatch_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'INSERT' THEN
        IF NEW.delivered_at IS NOT NULL OR NEW.confirmed_by IS NOT NULL THEN
            PERFORM fail('deliver_later', 'Add the lines first, then confirm delivery');
        END IF;
        RETURN NEW;
    END IF;
    IF NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['transporter', 'delivered_at', 'confirmed_by'] THEN
        PERFORM fail('fixed', 'Only transporter and delivery can change');
    END IF;
    IF OLD.delivered_at IS NOT NULL THEN PERFORM fail('confirmed', 'A delivery is confirmed once'); END IF;
    IF NEW.delivered_at IS NOT NULL THEN
        IF NEW.delivered_at > app_now() THEN PERFORM fail('future_delivery', 'Delivery time cannot be in the future'); END IF;
        IF NOT EXISTS (SELECT 1 FROM dispatch_lines WHERE dispatch_id = NEW.id) THEN
            PERFORM fail('no_lines', 'This dispatch has no items');
        END IF;
        NEW.confirmed_by := coalesce(actor(), NEW.confirmed_by);
        UPDATE order_lines ol
           SET delivered_qty = ol.delivered_qty + dl.qty,
               last_delivered_at = greatest(ol.last_delivered_at, NEW.delivered_at)
          FROM dispatch_lines dl
         WHERE dl.dispatch_id = NEW.id AND ol.id = dl.order_line_id;
        UPDATE orders SET status = 'delivered'
         WHERE id = NEW.order_id
           AND NOT EXISTS (SELECT 1 FROM order_lines WHERE order_id = NEW.order_id AND delivered_qty < qty);
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION dispatch_line_add() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF EXISTS (SELECT 1 FROM dispatches WHERE id = NEW.dispatch_id AND delivered_at IS NOT NULL) THEN
        PERFORM fail('confirmed', 'This dispatch is already delivered');
    END IF;
    UPDATE order_lines SET dispatched_qty = dispatched_qty + NEW.qty WHERE id = NEW.order_line_id;
    UPDATE orders o
       SET status = CASE WHEN EXISTS (SELECT 1 FROM order_lines WHERE order_id = o.id AND dispatched_qty < qty)
                         THEN 'part_dispatched' ELSE 'dispatched' END
     WHERE id = NEW.order_id;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION return_add() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE l order_lines;
BEGIN
    PERFORM need_admin();
    SELECT * INTO l FROM order_lines WHERE id = NEW.order_line_id FOR UPDATE;
    IF EXISTS (SELECT 1 FROM orders WHERE id = l.order_id AND earnings_status <> 'provisional') THEN
        PERFORM fail('earnings_locked', 'Returns are taken only before earnings lock');
    END IF;
    IF l.return_days = 0 OR l.last_delivered_at IS NULL
       OR app_now() > l.last_delivered_at + l.return_days * interval '1 day' THEN
        PERFORM fail('return_window', 'Outside the return window');
    END IF;
    NEW.returned_by := coalesce(actor(), NEW.returned_by);
    NEW.returned_at := app_now();
    UPDATE order_lines SET returned_qty = returned_qty + NEW.qty WHERE id = l.id;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION replacement_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE l order_lines;
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'INSERT' THEN
        SELECT * INTO l FROM order_lines WHERE id = NEW.order_line_id FOR UPDATE;
        IF l.return_days = 0 OR l.last_delivered_at IS NULL
           OR app_now() > l.last_delivered_at + l.return_days * interval '1 day' THEN
            PERFORM fail('return_window', 'Outside the return window');
        END IF;
        IF NEW.status <> 'open' THEN PERFORM fail('open_first', 'A replacement starts open'); END IF;
        NEW.made_by := coalesce(actor(), NEW.made_by);
        NEW.done_by := NULL;
        NEW.done_at := NULL;
        NEW.cancel_reason := NULL;
        UPDATE order_lines SET replacing_qty = replacing_qty + NEW.qty WHERE id = l.id;
        RETURN NEW;
    END IF;
    IF OLD.status <> 'open' OR NEW.status NOT IN ('delivered', 'cancelled')
       OR NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['status', 'done_by', 'done_at', 'cancel_reason'] THEN
        PERFORM fail('finished', 'A replacement finishes once, as delivered or cancelled');
    END IF;
    IF NEW.status = 'cancelled' AND coalesce(btrim(NEW.cancel_reason), '') = '' THEN
        PERFORM fail('reason_needed', 'Give a reason to cancel');
    END IF;
    NEW.done_by := coalesce(actor(), NEW.done_by);
    NEW.done_at := app_now();
    UPDATE order_lines SET replacing_qty = replacing_qty - OLD.qty WHERE id = OLD.order_line_id;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION refund_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE l order_lines;
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'UPDATE' THEN
        IF OLD.status = 'refunded' THEN PERFORM fail('final', 'A refunded refund is final'); END IF;
        IF NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['status', 'transaction_id', 'remark', 'refunded_at', 'refunded_by'] THEN
            PERFORM fail('fixed', 'Only the refund outcome can change');
        END IF;
        IF NEW.status = 'refunded' THEN
            NEW.refunded_by := coalesce(actor(), NEW.refunded_by);
            NEW.refunded_at := app_now();
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.status <> 'scheduled' THEN PERFORM fail('scheduled_first', 'A refund starts as scheduled'); END IF;
    PERFORM 1 FROM payments WHERE id = NEW.payment_id FOR UPDATE;
    IF NEW.order_line_id IS NULL AND EXISTS (SELECT 1 FROM invoices WHERE payment_id = NEW.payment_id) THEN
        PERFORM fail('line_needed', 'This payment has an invoice: pick the item to refund');
    END IF;
    IF NEW.order_line_id IS NOT NULL THEN
        SELECT ol.* INTO l FROM order_lines ol JOIN orders o ON o.id = ol.order_id
        WHERE ol.id = NEW.order_line_id AND o.payment_id = NEW.payment_id;
        IF NOT FOUND THEN PERFORM fail('wrong_line', 'The item is not in the order of this payment'); END IF;
        IF NEW.amount_paise + coalesce((SELECT sum(amount_paise) FROM refunds WHERE order_line_id = l.id), 0) > l.paid_paise THEN
            PERFORM fail('too_much', 'Refunds cannot exceed what was paid for the item');
        END IF;
    END IF;
    IF NEW.amount_paise + coalesce((SELECT sum(amount_paise) FROM refunds WHERE payment_id = NEW.payment_id), 0)
       > (SELECT amount_paise FROM payments WHERE id = NEW.payment_id) THEN
        PERFORM fail('too_much', 'Refunds cannot exceed the payment');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION make_credit_note() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE il invoice_lines; inv invoices;
BEGIN
    IF NEW.status <> 'refunded' OR OLD.status = 'refunded' OR NEW.order_line_id IS NULL THEN RETURN NULL; END IF;
    SELECT * INTO il FROM invoice_lines WHERE order_line_id = NEW.order_line_id;
    IF NOT FOUND THEN RETURN NULL; END IF;
    SELECT * INTO inv FROM invoices WHERE id = il.invoice_id;
    INSERT INTO credit_notes (number, refund_id, invoice_id, line_no, issued_at, gst_bp, place_of_supply,
                              total_paise, taxable_paise, gst_paise, cgst_paise, sgst_paise, igst_paise)
    SELECT next_number('credit_note'), NEW.id, il.invoice_id, il.line_no, app_now(), il.gst_bp, inv.place_of_supply,
           g.taxable + g.gst, g.taxable, g.gst, g.cgst, g.sgst, g.igst
    FROM gst_parts(NEW.amount_paise, il.gst_bp, inv.seller_state_code = inv.place_of_supply) g;
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION remittance_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'UPDATE' AND (NEW.order_id <> OLD.order_id OR NEW.distributor_id <> OLD.distributor_id) THEN
        PERFORM fail('fixed', 'Order and distributor cannot change');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM orders o JOIN payments p ON p.id = o.payment_id
                   WHERE o.id = NEW.order_id AND p.collected_by = 'distributor'
                     AND EXISTS (SELECT 1 FROM order_lines WHERE order_id = o.id AND distributor_id = NEW.distributor_id)) THEN
        PERFORM fail('not_distributor_paid', 'Only for orders whose payment a distributor of the order took');
    END IF;
    IF EXISTS (SELECT 1 FROM orders WHERE id = NEW.order_id AND earnings_status = 'settled') THEN
        PERFORM fail('settled', 'Fixed after settlement');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION settlement_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN PERFORM fail('no_edits', 'Settlements cannot be edited'); END IF;
    PERFORM need_admin();
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION settlement_order_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s settlements; ord orders; so_far bigint;
BEGIN
    IF TG_OP = 'UPDATE' THEN PERFORM fail('no_edits', 'Settlements cannot be edited'); END IF;
    PERFORM need_admin();
    SELECT * INTO s FROM settlements WHERE id = NEW.settlement_id FOR UPDATE;
    SELECT * INTO ord FROM orders WHERE id = NEW.order_id;
    IF ord.earnings_status <> 'locked' OR ord.partner_id IS DISTINCT FROM s.partner_id THEN
        PERFORM fail('not_settleable', 'Only locked earnings of the same Partner');
    END IF;
    IF (SELECT collected_by FROM payments WHERE id = ord.payment_id) = 'distributor'
       AND (NOT EXISTS (SELECT 1 FROM distributor_remittances WHERE order_id = ord.id)
            OR EXISTS (SELECT 1 FROM distributor_remittances WHERE order_id = ord.id AND status <> 'reconciled')) THEN
        PERFORM fail('not_reconciled', 'The distributor money for this order is not reconciled');
    END IF;
    IF s.method = 'cash' THEN
        IF (SELECT method FROM payments WHERE id = ord.payment_id) <> 'cash' THEN
            PERFORM fail('not_cash', 'Settle in cash only when the customer paid cash');
        END IF;
        SELECT coalesce(sum(order_earnings(order_id)), 0) INTO so_far FROM settlement_orders WHERE settlement_id = s.id;
        IF so_far + order_earnings(ord.id) >= 20000000 THEN
            PERFORM fail('cash_limit', 'A cash settlement must stay under Rs 2 lakh');
        END IF;
    END IF;
    UPDATE orders SET earnings_status = 'settled' WHERE id = ord.id;
    RETURN NEW;
END $$;
`;
