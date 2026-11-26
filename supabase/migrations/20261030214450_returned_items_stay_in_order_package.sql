/*
# Keep "Eksik Geldi" inside the order package

1. Modified tables
- `order_package_items` gets `returned_at` (timestamptz, nullable). Null means the item arrived; a timestamp means it was marked as missing on delivery.

2. Modified functions
- `workspace_return_items` now only marks the selected items of that order as missing. It no longer adds them to the live missing list.
- `workspace_list_orders` includes `returned_at` for each item.

3. Security
- No grant or policy changes. Both functions keep their existing token-validated access.

Notes:
- Deleting an order is unchanged and never touches the live list.
- The migration is safe to re-run.
*/

ALTER TABLE order_package_items ADD COLUMN IF NOT EXISTS returned_at timestamptz;

CREATE OR REPLACE FUNCTION public.workspace_return_items(p_token text, p_order_id uuid, p_item_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_count integer := 0;
BEGIN
IF p_item_ids IS NULL OR cardinality(p_item_ids) = 0 THEN
RAISE EXCEPTION 'nothing_selected';
END IF;

PERFORM 1 FROM order_packages WHERE id = p_order_id AND workspace_id = v_workspace;
IF NOT FOUND THEN
RAISE EXCEPTION 'order_not_found';
END IF;

UPDATE order_package_items
SET returned_at = now()
WHERE package_id = p_order_id AND id = ANY(p_item_ids) AND returned_at IS NULL;

GET DIAGNOSTICS v_count = ROW_COUNT;

IF v_count = 0 THEN
RAISE EXCEPTION 'nothing_selected';
END IF;

RETURN v_count;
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
