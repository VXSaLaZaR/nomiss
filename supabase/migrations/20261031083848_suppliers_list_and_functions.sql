/*
# Suppliers list

1. New table: `suppliers`
- Stores the businesses the workspace buys from.
- Columns: id, workspace_id, name (required), phone, email, notes (all optional), created_at.

2. New functions (token-checked, same pattern as the other workspace functions)
- `suppliers_list(p_token)`: lists suppliers sorted by name.
- `suppliers_save(p_token, p_id, p_name, p_phone, p_email, p_notes)`: creates a supplier when p_id is null, otherwise updates that supplier. Empty optional fields are stored as empty (null).
- `suppliers_delete(p_token, p_item_id)`: removes one supplier.

3. Security
- RLS is enabled on `suppliers` with no policies and no direct table grants, so the table is only reachable through the functions above.
- The functions are callable by the anonymous and signed-in roles, matching the existing workspace functions.

Notes:
- Suppliers are independent of the missing list, return list and orders. Deleting a supplier does not change any other data.
*/

CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 200),
  phone text CHECK (phone IS NULL OR char_length(phone) <= 50),
  email text CHECK (email IS NULL OR char_length(email) <= 200),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS suppliers_workspace_name_idx ON suppliers (workspace_id, name);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON suppliers FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.suppliers_list(p_token text)
RETURNS SETOF suppliers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
RETURN QUERY
SELECT * FROM suppliers
WHERE workspace_id = v_workspace
ORDER BY lower(name) ASC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.suppliers_save(
p_token text,
p_id uuid,
p_name text,
p_phone text,
p_email text,
p_notes text
)
RETURNS suppliers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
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

CREATE OR REPLACE FUNCTION public.suppliers_delete(p_token text, p_item_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
DELETE FROM suppliers WHERE id = p_item_id AND workspace_id = v_workspace;

IF NOT FOUND THEN
RAISE EXCEPTION 'supplier_not_found';
END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.suppliers_list(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.suppliers_save(text, uuid, text, text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.suppliers_delete(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.suppliers_list(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.suppliers_save(text, uuid, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.suppliers_delete(text, uuid) TO anon, authenticated;
