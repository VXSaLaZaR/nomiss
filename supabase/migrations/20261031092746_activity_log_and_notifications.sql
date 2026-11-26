/*
# Activity log for the shared workspace

1. New table: `activity_log`
- Records important actions taken in a workspace: who did it, from which device, what kind of action, the product or supplier name, and an optional quantity.
- Columns: id, workspace_id, actor_name, device_id, action, subject, quantity, created_at.

2. New functions (token-checked, same pattern as the other workspace functions)
- `activity_add(p_token, p_actor, p_device, p_action, p_subject, p_quantity)`: records one entry. Only known action names are accepted.
- `activity_list(p_token)`: returns the 100 most recent entries for the workspace, newest first.

3. Security
- RLS is enabled on `activity_log` with no policies and no direct table grants, so the table is reachable only through the functions above.
- Both functions validate their inputs and are callable by the anonymous and signed-in roles, matching the existing workspace functions.

Notes:
- Recording an entry never changes the list, orders, returns or suppliers.
*/

CREATE TABLE IF NOT EXISTS activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  actor_name text NOT NULL CHECK (char_length(trim(actor_name)) > 0 AND char_length(actor_name) <= 60),
  device_id text NOT NULL CHECK (char_length(device_id) BETWEEN 1 AND 100),
  action text NOT NULL CHECK (action IN (
    'item_added',
    'item_removed',
    'item_quantity_changed',
    'list_shared',
    'order_placed',
    'order_received',
    'order_deleted',
    'order_returned',
    'return_added',
    'return_removed',
    'supplier_saved',
    'supplier_removed'
  )),
  subject text CHECK (subject IS NULL OR char_length(subject) <= 200),
  quantity integer CHECK (quantity IS NULL OR (quantity >= 0 AND quantity <= 100000)),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS activity_log_workspace_created_idx ON activity_log (workspace_id, created_at DESC);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON activity_log FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.activity_add(
  p_token text,
  p_actor text,
  p_device text,
  p_action text,
  p_subject text,
  p_quantity integer
)
RETURNS activity_log
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
  v_row activity_log;
BEGIN
  IF p_actor IS NULL OR char_length(trim(p_actor)) = 0 OR char_length(trim(p_actor)) > 60 THEN
    RAISE EXCEPTION 'invalid_actor';
  END IF;
  IF p_device IS NULL OR char_length(p_device) = 0 OR char_length(p_device) > 100 THEN
    RAISE EXCEPTION 'invalid_device';
  END IF;
  IF p_action IS NULL OR p_action NOT IN (
    'item_added', 'item_removed', 'item_quantity_changed', 'list_shared',
    'order_placed', 'order_received', 'order_deleted', 'order_returned',
    'return_added', 'return_removed', 'supplier_saved', 'supplier_removed'
  ) THEN
    RAISE EXCEPTION 'invalid_action';
  END IF;
  IF p_subject IS NOT NULL AND char_length(p_subject) > 200 THEN
    RAISE EXCEPTION 'invalid_subject';
  END IF;

  INSERT INTO activity_log (workspace_id, actor_name, device_id, action, subject, quantity)
  VALUES (
    v_workspace,
    trim(p_actor),
    p_device,
    p_action,
    nullif(trim(coalesce(p_subject, '')), ''),
    p_quantity
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.activity_list(p_token text)
RETURNS SETOF activity_log
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
  RETURN QUERY
    SELECT * FROM activity_log
    WHERE workspace_id = v_workspace
    ORDER BY created_at DESC
    LIMIT 100;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.activity_add(text, text, text, text, text, integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.activity_list(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.activity_add(text, text, text, text, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activity_list(text) TO anon, authenticated;
