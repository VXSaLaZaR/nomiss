/*
# In-line activity stamps on returns and orders

1. Modified Tables
- `return_items` gains last_actor / last_action / last_action_at, matching missing_items.
- `order_packages` gains last_status_actor / last_status_at so the received/pending change can be shown on the card.

2. Modified Functions
- `return_items_add` now records who added the row.
- `workspace_set_order_status` records who changed the status.
- `workspace_list_orders` returns those status stamp fields.
- `workspace_return_items` records the actor on both the order mark and the live missing-list row.

3. Security
- Execute grants stay on anon and authenticated only. Tables remain unreachable except through these functions.

4. Notes
- Re-running is safe: columns use IF NOT EXISTS. Function signatures that gained an argument drop the old overload first.
*/

ALTER TABLE return_items ADD COLUMN IF NOT EXISTS last_actor text CHECK (last_actor IS NULL OR char_length(last_actor) BETWEEN 1 AND 60);
ALTER TABLE return_items ADD COLUMN IF NOT EXISTS last_action text CHECK (last_action IS NULL OR last_action IN ('added', 'quantity_changed'));
ALTER TABLE return_items ADD COLUMN IF NOT EXISTS last_action_at timestamptz;

ALTER TABLE order_packages ADD COLUMN IF NOT EXISTS last_status_actor text CHECK (last_status_actor IS NULL OR char_length(last_status_actor) BETWEEN 1 AND 60);
ALTER TABLE order_packages ADD COLUMN IF NOT EXISTS last_status_at timestamptz;

DROP FUNCTION IF EXISTS return_items_add(text, text, integer, text, text);
DROP FUNCTION IF EXISTS public.return_items_add(text, text, integer, text, text);
DROP FUNCTION IF EXISTS workspace_set_order_status(text, uuid, text);
DROP FUNCTION IF EXISTS public.workspace_set_order_status(text, uuid, text);
DROP FUNCTION IF EXISTS workspace_return_items(text, uuid, uuid[]);
DROP FUNCTION IF EXISTS public.workspace_return_items(text, uuid, uuid[]);

CREATE OR REPLACE FUNCTION public.return_items_add(
  p_token text,
  p_name text,
  p_quantity integer,
  p_unit text,
  p_photo text,
  p_actor text
)
RETURNS return_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_actor text := nullif(left(trim(coalesce(p_actor, '')), 60), '');
v_photo uuid;
v_row return_items;
BEGIN
IF p_name IS NULL OR char_length(trim(p_name)) = 0 OR char_length(p_name) > 200 THEN
RAISE EXCEPTION 'invalid_name';
END IF;
IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100000 THEN
RAISE EXCEPTION 'invalid_quantity';
END IF;
IF p_unit IS NULL OR p_unit NOT IN ('piece', 'case', 'kilogram') THEN
RAISE EXCEPTION 'invalid_unit';
END IF;
IF v_actor IS NULL THEN
RAISE EXCEPTION 'invalid_actor';
END IF;

IF p_photo IS NOT NULL THEN
INSERT INTO product_photos (workspace_id, data)
VALUES (v_workspace, p_photo)
RETURNING id INTO v_photo;
END IF;

INSERT INTO return_items (workspace_id, name, quantity, unit, photo_id, last_actor, last_action, last_action_at)
VALUES (v_workspace, trim(p_name), p_quantity, p_unit, v_photo, v_actor, 'added', now())
RETURNING * INTO v_row;

RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.workspace_set_order_status(
  p_token text,
  p_order_id uuid,
  p_status text,
  p_actor text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_actor text := nullif(left(trim(coalesce(p_actor, '')), 60), '');
BEGIN
IF p_status IS NULL OR p_status NOT IN ('ordered', 'received') THEN
RAISE EXCEPTION 'invalid_status';
END IF;
IF v_actor IS NULL THEN
RAISE EXCEPTION 'invalid_actor';
END IF;

UPDATE order_packages
SET status = p_status,
last_status_actor = v_actor,
last_status_at = now()
WHERE id = p_order_id AND workspace_id = v_workspace;

IF NOT FOUND THEN
RAISE EXCEPTION 'order_not_found';
END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.workspace_list_orders(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_result jsonb;
BEGIN
SELECT coalesce(jsonb_agg(pkg ORDER BY pkg.created_at DESC), '[]'::jsonb)
INTO v_result
FROM (
SELECT
p.id,
p.order_date,
p.status,
p.created_at,
p.last_status_actor,
p.last_status_at,
(
SELECT coalesce(
jsonb_agg(
jsonb_build_object(
'id', i.id,
'name', i.name,
'quantity', i.quantity,
'unit', i.unit,
'photo_id', i.photo_id,
'returned_at', i.returned_at
)
ORDER BY i.created_at
),
'[]'::jsonb
)
FROM order_package_items i
WHERE i.package_id = p.id
) AS items
FROM order_packages p
WHERE p.workspace_id = v_workspace
) pkg;

RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.workspace_return_items(
  p_token text,
  p_order_id uuid,
  p_item_ids uuid[],
  p_actor text
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_actor text := nullif(left(trim(coalesce(p_actor, '')), 60), '');
v_count integer := 0;
r record;
BEGIN
IF v_actor IS NULL THEN
RAISE EXCEPTION 'invalid_actor';
END IF;
IF p_item_ids IS NULL OR cardinality(p_item_ids) = 0 THEN
RAISE EXCEPTION 'nothing_selected';
END IF;

PERFORM 1 FROM order_packages WHERE id = p_order_id AND workspace_id = v_workspace;
IF NOT FOUND THEN
RAISE EXCEPTION 'order_not_found';
END IF;

FOR r IN
SELECT id, name, quantity, unit, photo_id
FROM order_package_items
WHERE package_id = p_order_id AND id = ANY(p_item_ids) AND returned_at IS NULL
ORDER BY created_at
LOOP
PERFORM merge_missing_item(v_workspace, r.name, r.quantity, r.unit, r.photo_id, 'add');
UPDATE missing_items
SET last_actor = v_actor,
last_action = CASE WHEN last_action IS NULL THEN 'added' ELSE 'quantity_changed' END,
last_action_at = now()
WHERE workspace_id = v_workspace
AND lower(name) = lower(r.name)
AND unit = r.unit;
UPDATE order_package_items SET returned_at = now() WHERE id = r.id;
v_count := v_count + 1;
END LOOP;

IF v_count = 0 THEN
RAISE EXCEPTION 'nothing_selected';
END IF;

RETURN v_count;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.return_items_add(text, text, integer, text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.workspace_set_order_status(text, uuid, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.workspace_return_items(text, uuid, uuid[], text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.return_items_add(text, text, integer, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.workspace_set_order_status(text, uuid, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.workspace_return_items(text, uuid, uuid[], text) TO anon, authenticated;
