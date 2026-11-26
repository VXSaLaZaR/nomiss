/*
# Remove the room unit and add an independent return items list

1. Removed unit
- The 'room' (oda) unit is no longer accepted. Units are now 'piece' (adet), 'case' (koli) and 'kilogram' (kilogram). No existing rows use 'room', so no data is changed.
- `missing_items` and `order_package_items` unit checks are restored to the three remaining units.
- `workspace_add_item` accepts the same three units.

2. New table: `return_items`
- Holds products the business wants to return to suppliers. It is completely separate from the missing list and from orders.
- Columns: id, workspace_id, name, quantity, unit, photo_id (optional product photo), created_at.

3. New functions (all token-checked, same pattern as the missing list)
- `return_items_list(p_token)`: lists return items for the workspace, oldest first.
- `return_items_add(p_token, p_name, p_quantity, p_unit, p_photo)`: adds a return item and stores its optional photo.
- `return_items_delete(p_token, p_item_id)`: removes one return item.

4. Security
- RLS is enabled on `return_items` with no policies and no direct table grants, so the table can only be reached through the functions above.
- The functions are callable by the anonymous and signed-in roles, matching the existing workspace functions.

Notes:
- Deleting a return item does not affect the missing list or any order.
*/

UPDATE missing_items SET unit = 'piece' WHERE unit = 'room' AND false;

ALTER TABLE missing_items DROP CONSTRAINT IF EXISTS missing_items_unit_check;
ALTER TABLE missing_items ADD CONSTRAINT missing_items_unit_check
  CHECK (unit IN ('piece', 'case', 'kilogram'));

ALTER TABLE order_package_items DROP CONSTRAINT IF EXISTS order_package_items_unit_check;
ALTER TABLE order_package_items ADD CONSTRAINT order_package_items_unit_check
  CHECK (unit IN ('piece', 'case', 'kilogram'));

CREATE TABLE IF NOT EXISTS return_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 200),
  quantity integer NOT NULL CHECK (quantity >= 1 AND quantity <= 100000),
  unit text NOT NULL CHECK (unit IN ('piece', 'case', 'kilogram')),
  photo_id uuid REFERENCES product_photos(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS return_items_workspace_created_idx ON return_items (workspace_id, created_at);

ALTER TABLE return_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON return_items FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.workspace_add_item(p_token text, p_name text, p_quantity integer, p_unit text, p_photo text)
RETURNS missing_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_photo uuid;
v_row missing_items;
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

IF p_photo IS NOT NULL THEN
INSERT INTO product_photos (workspace_id, data)
VALUES (v_workspace, p_photo)
RETURNING id INTO v_photo;
END IF;

INSERT INTO missing_items (workspace_id, name, quantity, unit, photo_id)
VALUES (v_workspace, trim(p_name), p_quantity, p_unit, v_photo)
RETURNING * INTO v_row;

RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.return_items_list(p_token text)
RETURNS SETOF return_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
RETURN QUERY
SELECT * FROM return_items
WHERE workspace_id = v_workspace
ORDER BY created_at ASC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.return_items_add(p_token text, p_name text, p_quantity integer, p_unit text, p_photo text)
RETURNS return_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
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

IF p_photo IS NOT NULL THEN
INSERT INTO product_photos (workspace_id, data)
VALUES (v_workspace, p_photo)
RETURNING id INTO v_photo;
END IF;

INSERT INTO return_items (workspace_id, name, quantity, unit, photo_id)
VALUES (v_workspace, trim(p_name), p_quantity, p_unit, v_photo)
RETURNING * INTO v_row;

RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.return_items_delete(p_token text, p_item_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
DELETE FROM return_items WHERE id = p_item_id AND workspace_id = v_workspace;

IF NOT FOUND THEN
RAISE EXCEPTION 'item_not_found';
END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.return_items_list(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.return_items_add(text, text, integer, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.return_items_delete(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.return_items_list(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.return_items_add(text, text, integer, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.return_items_delete(text, uuid) TO anon, authenticated;
