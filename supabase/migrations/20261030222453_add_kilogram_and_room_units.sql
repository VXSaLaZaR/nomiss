/*
# Add kilogram and room units

1. Modified tables
- `missing_items` and `order_package_items`: the unit check now accepts 'piece' (adet), 'case' (koli), 'kilogram' (kilogram) and 'room' (oda).

2. Modified functions
- `workspace_add_item` accepts the same four units when adding a product to the live missing list.

3. Security
- No grant or policy changes.

Notes:
- Existing rows keep their current units; nothing is converted or deleted.
*/

ALTER TABLE missing_items DROP CONSTRAINT IF EXISTS missing_items_unit_check;
ALTER TABLE missing_items ADD CONSTRAINT missing_items_unit_check
  CHECK (unit IN ('piece', 'case', 'kilogram', 'room'));

ALTER TABLE order_package_items DROP CONSTRAINT IF EXISTS order_package_items_unit_check;
ALTER TABLE order_package_items ADD CONSTRAINT order_package_items_unit_check
  CHECK (unit IN ('piece', 'case', 'kilogram', 'room'));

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
IF p_unit IS NULL OR p_unit NOT IN ('piece', 'case', 'kilogram', 'room') THEN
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
