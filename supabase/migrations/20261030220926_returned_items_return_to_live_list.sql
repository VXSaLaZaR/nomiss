/*
# Return selected order items to the live missing list

1. Modified functions
- `workspace_return_items` again adds each selected item to the live missing list (page 1), using the same merge rule as before.
- Each returned item is also marked on its order (`returned_at`), so it shows as "Eksik geldi" on page 2 and cannot be returned twice.

2. Security
- No grant or policy changes. The function keeps its existing token-validated access.

Notes:
- Items already marked as returned are skipped, so they are not added to the live list again.
- Deleting an order is unchanged.
*/

CREATE OR REPLACE FUNCTION public.workspace_return_items(p_token text, p_order_id uuid, p_item_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_count integer := 0;
r record;
BEGIN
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
UPDATE order_package_items SET returned_at = now() WHERE id = r.id;
v_count := v_count + 1;
END LOOP;

IF v_count = 0 THEN
RAISE EXCEPTION 'nothing_selected';
END IF;

RETURN v_count;
END;
$function$;
