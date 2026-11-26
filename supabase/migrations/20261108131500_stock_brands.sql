/*
# Stock tracking brands

Stores brand contacts for the quick-access stock module.
Reachable only through token-checked functions, same as suppliers.
*/

CREATE TABLE IF NOT EXISTS stock_brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 200),
  contact_name text CHECK (contact_name IS NULL OR char_length(contact_name) <= 120),
  phone text CHECK (phone IS NULL OR char_length(phone) <= 50),
  email text CHECK (email IS NULL OR char_length(email) <= 200),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS stock_brands_workspace_name_idx ON stock_brands (workspace_id, name);

ALTER TABLE stock_brands ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON stock_brands FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.stocks_list(p_token text)
RETURNS SETOF stock_brands
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
  RETURN QUERY
    SELECT * FROM stock_brands
    WHERE workspace_id = v_workspace
    ORDER BY lower(name) ASC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.stocks_save(
  p_token text,
  p_id uuid,
  p_name text,
  p_contact text,
  p_phone text,
  p_email text
)
RETURNS stock_brands
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_workspace uuid := owner_workspace_id_for_token(p_token);
  v_name text := trim(coalesce(p_name, ''));
  v_contact text := nullif(trim(coalesce(p_contact, '')), '');
  v_phone text := nullif(trim(coalesce(p_phone, '')), '');
  v_email text := nullif(trim(coalesce(p_email, '')), '');
  v_row stock_brands;
BEGIN
  IF char_length(v_name) = 0 OR char_length(v_name) > 200 THEN
    RAISE EXCEPTION 'invalid_name';
  END IF;
  IF v_contact IS NOT NULL AND char_length(v_contact) > 120 THEN
    RAISE EXCEPTION 'invalid_name';
  END IF;
  IF v_phone IS NOT NULL AND char_length(v_phone) > 50 THEN
    RAISE EXCEPTION 'invalid_phone';
  END IF;
  IF v_email IS NOT NULL AND (char_length(v_email) > 200 OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN
    RAISE EXCEPTION 'invalid_email';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO stock_brands (workspace_id, name, contact_name, phone, email)
    VALUES (v_workspace, v_name, v_contact, v_phone, v_email)
    RETURNING * INTO v_row;
  ELSE
    UPDATE stock_brands
    SET name = v_name, contact_name = v_contact, phone = v_phone, email = v_email
    WHERE id = p_id AND workspace_id = v_workspace
    RETURNING * INTO v_row;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'stock_not_found';
    END IF;
  END IF;

  RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.stocks_delete(p_token text, p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_workspace uuid := owner_workspace_id_for_token(p_token);
BEGIN
  DELETE FROM stock_brands WHERE id = p_id AND workspace_id = v_workspace;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'stock_not_found';
  END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.stocks_list(text), public.stocks_save(text, uuid, text, text, text, text), public.stocks_delete(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.stocks_list(text), public.stocks_save(text, uuid, text, text, text, text), public.stocks_delete(text, uuid) TO anon, authenticated;
