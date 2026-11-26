/*
# Shared workspace with owner login and employee invite links

1. New Tables
- `workspaces`
  - `id` (uuid, primary key)
  - `owner_id` (uuid, unique, the signed-in owner; defaults to the current user)
  - `invite_token` (text, unique, 64 random characters used in the employee invite link)
  - `created_at` (timestamptz)

2. Modified Tables
- `missing_items` gains `workspace_id` (uuid, references `workspaces`, cascades on delete).
  Rows created before this migration have no workspace and stay hidden from every user.
- Direct access to `missing_items` is revoked from the public roles and all policies on it are removed.

3. Functions (all run with owner rights and validate their inputs)
- `get_or_create_workspace()` returns the owner's workspace (signed-in owners only).
- `rotate_invite_token()` replaces the owner's invite token, so the previous link stops working.
- `workspace_list_items(token)`, `workspace_add_item(...)`, `workspace_set_item_quantity(...)`, `workspace_delete_item(...)`
  let anyone holding a valid invite token read and edit that workspace's list. They are the only way to reach the list.
- `workspace_id_for_token(token)` is an internal helper and is not callable by app users.

4. Security
- Row level security stays enabled on `workspaces` and `missing_items` with no direct grants, so the tables are reachable only through the functions above.
- Invite tokens are the only credential employees need; they are never listed to other users.

5. Notes
- Owners read their own invite token through `get_or_create_workspace()`.
- Rotating the token immediately revokes every link that was shared before.
*/

CREATE TABLE IF NOT EXISTS workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL UNIQUE DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  invite_token text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

ALTER TABLE missing_items ADD COLUMN IF NOT EXISTS workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS missing_items_workspace_created_idx ON missing_items (workspace_id, created_at);

DROP POLICY IF EXISTS "anon_select_missing_items" ON missing_items;
DROP POLICY IF EXISTS "anon_insert_missing_items" ON missing_items;
DROP POLICY IF EXISTS "anon_update_missing_items" ON missing_items;
DROP POLICY IF EXISTS "anon_delete_missing_items" ON missing_items;

REVOKE ALL ON missing_items FROM anon, authenticated;

CREATE OR REPLACE FUNCTION get_or_create_workspace()
RETURNS workspaces
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row workspaces;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  INSERT INTO workspaces (owner_id) VALUES (auth.uid())
  ON CONFLICT (owner_id) DO NOTHING;

  SELECT * INTO v_row FROM workspaces WHERE owner_id = auth.uid();
  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION rotate_invite_token()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_token text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  UPDATE workspaces
  SET invite_token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
  WHERE owner_id = auth.uid()
  RETURNING invite_token INTO v_token;

  IF v_token IS NULL THEN
    RAISE EXCEPTION 'workspace_not_found';
  END IF;

  RETURN v_token;
END;
$$;

CREATE OR REPLACE FUNCTION workspace_id_for_token(p_token text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_token IS NULL OR length(p_token) = 0 THEN
    RAISE EXCEPTION 'invalid_invite';
  END IF;

  SELECT id INTO v_id FROM workspaces WHERE invite_token = p_token;
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'invalid_invite';
  END IF;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION workspace_list_items(p_token text)
RETURNS SETOF missing_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
  RETURN QUERY
    SELECT * FROM missing_items
    WHERE workspace_id = v_workspace
    ORDER BY created_at ASC;
END;
$$;

CREATE OR REPLACE FUNCTION workspace_add_item(p_token text, p_name text, p_quantity integer, p_unit text)
RETURNS missing_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
  v_row missing_items;
BEGIN
  IF p_name IS NULL OR char_length(trim(p_name)) = 0 OR char_length(p_name) > 200 THEN
    RAISE EXCEPTION 'invalid_name';
  END IF;
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100000 THEN
    RAISE EXCEPTION 'invalid_quantity';
  END IF;

  INSERT INTO missing_items (workspace_id, name, quantity, unit)
  VALUES (v_workspace, trim(p_name), p_quantity, p_unit)
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION workspace_set_item_quantity(p_token text, p_item_id uuid, p_quantity integer)
RETURNS missing_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
  v_row missing_items;
BEGIN
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100000 THEN
    RAISE EXCEPTION 'invalid_quantity';
  END IF;

  UPDATE missing_items
  SET quantity = p_quantity
  WHERE id = p_item_id AND workspace_id = v_workspace
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'item_not_found';
  END IF;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION workspace_delete_item(p_token text, p_item_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
  DELETE FROM missing_items WHERE id = p_item_id AND workspace_id = v_workspace;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'item_not_found';
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION get_or_create_workspace() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_or_create_workspace() TO authenticated;

REVOKE EXECUTE ON FUNCTION rotate_invite_token() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION rotate_invite_token() TO authenticated;

REVOKE EXECUTE ON FUNCTION workspace_id_for_token(text) FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION workspace_list_items(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION workspace_list_items(text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION workspace_add_item(text, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION workspace_add_item(text, text, integer, text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION workspace_set_item_quantity(text, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION workspace_set_item_quantity(text, uuid, integer) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION workspace_delete_item(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION workspace_delete_item(text, uuid) TO anon, authenticated;
