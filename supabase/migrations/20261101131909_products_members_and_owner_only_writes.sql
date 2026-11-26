/*
# Product catalog, employee roster, and owner-only supplier writes

1. New Tables
- `products`: the saved product catalog per workspace. Columns: id, workspace_id, name, quantity, unit (piece/case/kilogram), barcode (optional, unique per workspace), photo_id (optional, points to product_photos), created_at.
- `workspace_members`: employees who have opened the invite link. Columns: id, workspace_id, device_id, display_name, joined_at, last_seen_at. One row per device per workspace.

2. Security
- Both new tables have RLS enabled and no direct grants. All access goes through SECURITY DEFINER functions, the same pattern as the activity log.
- Reads (products_list) accept any valid invite token, so employees can see the catalog.
- Writes to products and reads of the roster (members_list) require the signed-in owner of the workspace. Employees cannot call them.
- Supplier save and delete now require the signed-in owner. Employees can still read suppliers through suppliers_list.

3. Functions
- owner_workspace_id_for_token: internal helper that returns the workspace only when the caller is signed in as its owner.
- products_list, products_save, products_delete
- members_touch (called by employees to register or refresh their presence), members_list (owner only)
- suppliers_save and suppliers_delete are replaced with the same signatures and an owner check.

4. Notes
- Barcodes are unique within a workspace. Saving a duplicate barcode fails with a clear error.
- Re-running this migration is safe: tables and indexes use IF NOT EXISTS and functions use CREATE OR REPLACE.
*/

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
  unit text NOT NULL CHECK (unit IN ('piece', 'case', 'kilogram')),
  barcode text CHECK (barcode IS NULL OR char_length(barcode) BETWEEN 1 AND 64),
  photo_id uuid REFERENCES product_photos(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS products_workspace_name_idx ON products (workspace_id, lower(name));
CREATE UNIQUE INDEX IF NOT EXISTS products_workspace_barcode_key ON products (workspace_id, barcode) WHERE barcode IS NOT NULL;

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON products FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS workspace_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  device_id text NOT NULL CHECK (char_length(device_id) BETWEEN 1 AND 100),
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 60),
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, device_id)
);

ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON workspace_members FROM anon, authenticated;

CREATE OR REPLACE FUNCTION owner_workspace_id_for_token(p_token text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_id uuid;
BEGIN
IF auth.uid() IS NULL THEN
RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
END IF;

SELECT id INTO v_id FROM workspaces
WHERE invite_token = p_token AND owner_id = auth.uid();

IF v_id IS NULL THEN
RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
END IF;

RETURN v_id;
END;
$function$;

CREATE OR REPLACE FUNCTION products_list(p_token text)
RETURNS SETOF products
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
RETURN QUERY
SELECT * FROM products
WHERE workspace_id = v_workspace
ORDER BY lower(name) ASC;
END;
$function$;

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

IF p_photo IS NOT NULL THEN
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
photo_id = coalesce(v_photo, photo_id)
WHERE id = p_id AND workspace_id = v_workspace
RETURNING * INTO v_row;

IF v_row.id IS NULL THEN
RAISE EXCEPTION 'product_not_found';
END IF;
END IF;

RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION products_delete(p_token text, p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := owner_workspace_id_for_token(p_token);
BEGIN
DELETE FROM products WHERE id = p_id AND workspace_id = v_workspace;

IF NOT FOUND THEN
RAISE EXCEPTION 'product_not_found';
END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION members_touch(p_token text, p_device text, p_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
v_name text := trim(coalesce(p_name, ''));
BEGIN
IF p_device IS NULL OR char_length(p_device) = 0 OR char_length(p_device) > 100 THEN
RAISE EXCEPTION 'invalid_device';
END IF;
IF char_length(v_name) = 0 OR char_length(v_name) > 60 THEN
RAISE EXCEPTION 'invalid_name';
END IF;

INSERT INTO workspace_members (workspace_id, device_id, display_name)
VALUES (v_workspace, p_device, v_name)
ON CONFLICT (workspace_id, device_id)
DO UPDATE SET display_name = excluded.display_name, last_seen_at = now();
END;
$function$;

CREATE OR REPLACE FUNCTION members_list(p_token text)
RETURNS SETOF workspace_members
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := owner_workspace_id_for_token(p_token);
BEGIN
RETURN QUERY
SELECT * FROM workspace_members
WHERE workspace_id = v_workspace
ORDER BY joined_at ASC;
END;
$function$;

CREATE OR REPLACE FUNCTION suppliers_save(p_token text, p_id uuid, p_name text, p_phone text, p_email text, p_notes text)
RETURNS suppliers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := owner_workspace_id_for_token(p_token);
v_name text := trim(coalesce(p_name, ''));
v_phone text := nullif(trim(coalesce(p_phone, '')), '');
v_email text := nullif(trim(coalesce(p_email, '')), '');
v_notes text := nullif(trim(coalesce(p_notes, '')), '');
v_row suppliers;
BEGIN
IF char_length(v_name) = 0 OR char_length(v_name) > 200 THEN
RAISE EXCEPTION 'invalid_name';
END IF;
IF v_phone IS NOT NULL AND char_length(v_phone) > 50 THEN
RAISE EXCEPTION 'invalid_phone';
END IF;
IF v_email IS NOT NULL AND (char_length(v_email) > 200 OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN
RAISE EXCEPTION 'invalid_email';
END IF;
IF v_notes IS NOT NULL AND char_length(v_notes) > 1000 THEN
RAISE EXCEPTION 'invalid_notes';
END IF;

IF p_id IS NULL THEN
INSERT INTO suppliers (workspace_id, name, phone, email, notes)
VALUES (v_workspace, v_name, v_phone, v_email, v_notes)
RETURNING * INTO v_row;
ELSE
UPDATE suppliers
SET name = v_name, phone = v_phone, email = v_email, notes = v_notes
WHERE id = p_id AND workspace_id = v_workspace
RETURNING * INTO v_row;
IF NOT FOUND THEN
RAISE EXCEPTION 'supplier_not_found';
END IF;
END IF;

RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION suppliers_delete(p_token text, p_item_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := owner_workspace_id_for_token(p_token);
BEGIN
DELETE FROM suppliers WHERE id = p_item_id AND workspace_id = v_workspace;

IF NOT FOUND THEN
RAISE EXCEPTION 'supplier_not_found';
END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION owner_workspace_id_for_token(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION products_list(text), products_save(text, uuid, text, integer, text, text, text), products_delete(text, uuid), members_touch(text, text, text), members_list(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION products_list(text), products_save(text, uuid, text, integer, text, text, text), products_delete(text, uuid), members_touch(text, text, text), members_list(text) TO anon, authenticated;
