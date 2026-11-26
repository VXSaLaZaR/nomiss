/*
# Per-item activity stamp and product photo clearing

1. Modified Tables
- `missing_items` gains three columns that record the most recent change to each row:
  - `last_actor` (who made the change, up to 60 characters)
  - `last_action` ('added' or 'quantity_changed')
  - `last_action_at` (when the change happened)
  Existing rows keep these as empty; the list shows the line only for rows that have one.

2. Modified Functions
- `workspace_add_item` now also takes the name of the person adding the item and stamps the row.
- `workspace_set_item_quantity` now also takes that name and stamps the row on every quantity change.
- The old signatures are removed so calls always carry the actor name.
- `products_save` accepts an empty photo value to clear a product's photo, and rejects anything that is not an image data value.

3. Security
- Execute permission is limited to the anonymous and signed-in API roles, matching the other item functions.
- Nothing is exposed to tables directly; the functions remain the only access path.

4. Notes
- Re-running this migration is safe: columns use IF NOT EXISTS and functions use CREATE OR REPLACE.
*/

ALTER TABLE missing_items ADD COLUMN IF NOT EXISTS last_actor text CHECK (last_actor IS NULL OR char_length(last_actor) BETWEEN 1 AND 60);
ALTER TABLE missing_items ADD COLUMN IF NOT EXISTS last_action text CHECK (last_action IS NULL OR last_action IN ('added', 'quantity_changed'));
ALTER TABLE missing_items ADD COLUMN IF NOT EXISTS last_action_at timestamptz;

DROP FUNCTION IF EXISTS workspace_add_item(text, text, integer, text, text);
DROP FUNCTION IF EXISTS workspace_set_item_quantity(text, uuid, integer);

CREATE OR REPLACE FUNCTION workspace_add_item(p_token text, p_name text, p_quantity integer, p_unit text, p_photo text, p_actor text)
RETURNS missing_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_actor text := nullif(left(trim(coalesce(p_actor, '')), 60), '');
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
IF v_actor IS NULL THEN
RAISE EXCEPTION 'invalid_actor';
END IF;

IF p_photo IS NOT NULL THEN
INSERT INTO product_photos (workspace_id, data)
VALUES (v_workspace, p_photo)
RETURNING id INTO v_photo;
END IF;

INSERT INTO missing_items (workspace_id, name, quantity, unit, photo_id, last_actor, last_action, last_action_at)
VALUES (v_workspace, trim(p_name), p_quantity, p_unit, v_photo, v_actor, 'added', now())
RETURNING * INTO v_row;

RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION workspace_set_item_quantity(p_token text, p_item_id uuid, p_quantity integer, p_actor text)
RETURNS missing_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_actor text := nullif(left(trim(coalesce(p_actor, '')), 60), '');
v_row missing_items;
BEGIN
IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100000 THEN
RAISE EXCEPTION 'invalid_quantity';
END IF;
IF v_actor IS NULL THEN
RAISE EXCEPTION 'invalid_actor';
END IF;

UPDATE missing_items
SET quantity = p_quantity,
last_actor = v_actor,
last_action = 'quantity_changed',
last_action_at = now()
WHERE id = p_item_id AND workspace_id = v_workspace
RETURNING * INTO v_row;

IF v_row.id IS NULL THEN
RAISE EXCEPTION 'item_not_found';
END IF;

RETURN v_row;
END;
$function$;

REVOKE EXECUTE ON FUNCTION workspace_add_item(text, text, integer, text, text, text), workspace_set_item_quantity(text, uuid, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION workspace_add_item(text, text, integer, text, text, text), workspace_set_item_quantity(text, uuid, integer, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION products_save(
  p_token text,
  p_id uuid,
  p_name text,
  p_quantity integer,
  p_unit text,
  p_barcode text,
  p_photo text
)
RETURNS products
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := owner_workspace_id_for_token(p_token);
v_name text := trim(coalesce(p_name, ''));
v_barcode text := nullif(trim(coalesce(p_barcode, '')), '');
v_photo uuid;
v_row products;
BEGIN
IF char_length(v_name) = 0 OR char_length(v_name) > 200 THEN
RAISE EXCEPTION 'invalid_name';
END IF;
IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100000 THEN
RAISE EXCEPTION 'invalid_quantity';
END IF;
IF p_unit IS NULL OR p_unit NOT IN ('piece', 'case', 'kilogram') THEN
RAISE EXCEPTION 'invalid_unit';
END IF;
IF v_barcode IS NOT NULL AND char_length(v_barcode) > 64 THEN
RAISE EXCEPTION 'invalid_barcode';
END IF;
IF p_photo IS NOT NULL AND p_photo <> '' AND left(p_photo, 11) <> 'data:image/' THEN
RAISE EXCEPTION 'invalid_photo';
END IF;

IF p_photo IS NOT NULL AND p_photo <> '' THEN
INSERT INTO product_photos (workspace_id, data)
VALUES (v_workspace, p_photo)
RETURNING id INTO v_photo;
END IF;

IF p_id IS NULL THEN
INSERT INTO products (workspace_id, name, quantity, unit, barcode, photo_id)
VALUES (v_workspace, v_name, p_quantity, p_unit, v_barcode, v_photo)
RETURNING * INTO v_row;
ELSE
UPDATE products
SET name = v_name,
quantity = p_quantity,
unit = p_unit,
barcode = v_barcode,
photo_id = CASE
WHEN p_photo IS NULL THEN photo_id
WHEN p_photo = '' THEN NULL
ELSE v_photo
END
WHERE id = p_id AND workspace_id = v_workspace
RETURNING * INTO v_row;

IF v_row.id IS NULL THEN
RAISE EXCEPTION 'product_not_found';
END IF;
END IF;

RETURN v_row;
END;
$function$;
