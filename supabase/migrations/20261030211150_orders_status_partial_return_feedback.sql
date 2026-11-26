/*
# Order status, placed orders, partial returns, duplicate-safe copy and feedback pool

1. New Tables
- `feedback_messages`: feedback sent from inside the app. Each entry can hold a text message, a voice recording (audio data) and a photo. Scoped to a workspace.

2. Modified Tables
- `order_packages`: now holds a `status` ('ordered', 'received', 'completed'). The one-package-per-day rule is removed, so an order is created each time the live list is placed as an order. The package is still dated with the day it was placed.
- `order_package_items`: unchanged, but items are now written when an order is placed (no longer on every add).

3. Functions
- `workspace_add_item` no longer takes an order date and no longer writes history. The old 6-argument version is removed.
- `workspace_place_order` moves every live item into a new order package dated today and empties the live list, in one step.
- `workspace_list_orders` returns status and creation time for each order, newest first.
- `workspace_set_order_status` changes an order's status.
- `workspace_delete_order` deletes an order and its items.
- `workspace_copy_order` copies an order's items back to the live list. The caller chooses 'add' (quantities are added to an existing item with the same name and unit) or 'replace' (the quantity is set to the order quantity).
- `workspace_return_items` copies selected items of a delivered order back to the live list ("missing on delivery"). Existing items with the same name and unit get their quantity added.
- `workspace_submit_feedback` stores a feedback entry.
- `merge_missing_item` and `order_package_for_day` are internal helpers. The day helper is removed because packages are no longer per day.

4. Security
- RLS is enabled on the new table with no policies and no direct grants, matching the existing design. All access goes through token-validated SECURITY DEFINER functions.
- Public functions are granted to anon and authenticated only. Internal helpers are not callable by client roles.

5. Notes
- Existing order packages created by the earlier daily design are kept and show as 'ordered'.
- Feedback audio is limited to about 1.1 MB of encoded data. Feedback photos use the same size limit as product photos.
*/

ALTER TABLE order_packages DROP CONSTRAINT IF EXISTS order_packages_workspace_day_key;

ALTER TABLE order_packages
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ordered'
  CHECK (status IN ('ordered', 'received', 'completed'));

CREATE INDEX IF NOT EXISTS order_packages_workspace_created_idx ON order_packages (workspace_id, created_at);

CREATE TABLE IF NOT EXISTS feedback_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  message text CHECK (message IS NULL OR char_length(message) <= 2000),
  audio text CHECK (audio IS NULL OR (audio LIKE 'data:audio/%' AND char_length(audio) <= 1100000)),
  photo text CHECK (photo IS NULL OR (photo LIKE 'data:image/jpeg;base64,%' AND char_length(photo) <= 400000)),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT feedback_has_content CHECK (message IS NOT NULL OR audio IS NOT NULL OR photo IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS feedback_messages_workspace_idx ON feedback_messages (workspace_id, created_at);

ALTER TABLE feedback_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON feedback_messages FROM anon, authenticated;

DROP FUNCTION IF EXISTS workspace_add_item(text, text, integer, text, text, date);
DROP FUNCTION IF EXISTS workspace_copy_order(text, uuid, date);
DROP FUNCTION IF EXISTS order_package_for_day(uuid, date);

CREATE OR REPLACE FUNCTION merge_missing_item(
  p_workspace uuid,
  p_name text,
  p_quantity integer,
  p_unit text,
  p_photo uuid,
  p_mode text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_existing uuid;
  v_existing_quantity integer;
BEGIN
  SELECT id, quantity INTO v_existing, v_existing_quantity
  FROM missing_items
  WHERE workspace_id = p_workspace AND lower(name) = lower(p_name) AND unit = p_unit
  ORDER BY created_at
  LIMIT 1;

  IF NOT FOUND THEN
    INSERT INTO missing_items (workspace_id, name, quantity, unit, photo_id)
    VALUES (p_workspace, p_name, p_quantity, p_unit, p_photo);
  ELSIF p_mode = 'add' THEN
    UPDATE missing_items SET quantity = least(v_existing_quantity + p_quantity, 100000) WHERE id = v_existing;
  ELSE
    UPDATE missing_items SET quantity = p_quantity WHERE id = v_existing;
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION merge_missing_item(uuid, text, integer, text, uuid, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION workspace_add_item(
  p_token text,
  p_name text,
  p_quantity integer,
  p_unit text,
  p_photo text
)
RETURNS missing_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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
  IF p_unit IS NULL OR p_unit NOT IN ('piece', 'case') THEN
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

CREATE OR REPLACE FUNCTION workspace_place_order(p_token text, p_order_date date)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
  v_package uuid;
  v_count integer;
BEGIN
  IF p_order_date IS NULL THEN
    RAISE EXCEPTION 'invalid_order_date';
  END IF;

  INSERT INTO order_packages (workspace_id, order_date)
  VALUES (v_workspace, p_order_date)
  RETURNING id INTO v_package;

  WITH moved AS (
    DELETE FROM missing_items
    WHERE workspace_id = v_workspace
    RETURNING name, quantity, unit, photo_id, created_at
  )
  INSERT INTO order_package_items (package_id, name, quantity, unit, photo_id, created_at)
  SELECT v_package, name, quantity, unit, photo_id, created_at FROM moved;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    RAISE EXCEPTION 'empty_list';
  END IF;

  RETURN v_package;
END;
$function$;

CREATE OR REPLACE FUNCTION workspace_list_orders(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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
              'photo_id', i.photo_id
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

CREATE OR REPLACE FUNCTION workspace_set_order_status(p_token text, p_order_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
  IF p_status IS NULL OR p_status NOT IN ('ordered', 'received', 'completed') THEN
    RAISE EXCEPTION 'invalid_status';
  END IF;

  UPDATE order_packages SET status = p_status
  WHERE id = p_order_id AND workspace_id = v_workspace;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'order_not_found';
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION workspace_delete_order(p_token text, p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
  DELETE FROM order_packages WHERE id = p_order_id AND workspace_id = v_workspace;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'order_not_found';
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION workspace_copy_order(p_token text, p_order_id uuid, p_mode text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
  v_count integer := 0;
  r record;
BEGIN
  IF p_mode IS NULL OR p_mode NOT IN ('add', 'replace') THEN
    RAISE EXCEPTION 'invalid_mode';
  END IF;

  PERFORM 1 FROM order_packages WHERE id = p_order_id AND workspace_id = v_workspace;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'order_not_found';
  END IF;

  FOR r IN
    SELECT name, quantity, unit, photo_id
    FROM order_package_items
    WHERE package_id = p_order_id
    ORDER BY created_at
  LOOP
    PERFORM merge_missing_item(v_workspace, r.name, r.quantity, r.unit, r.photo_id, p_mode);
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$function$;

CREATE OR REPLACE FUNCTION workspace_return_items(p_token text, p_order_id uuid, p_item_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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
    SELECT name, quantity, unit, photo_id
    FROM order_package_items
    WHERE package_id = p_order_id AND id = ANY(p_item_ids)
    ORDER BY created_at
  LOOP
    PERFORM merge_missing_item(v_workspace, r.name, r.quantity, r.unit, r.photo_id, 'add');
    v_count := v_count + 1;
  END LOOP;

  IF v_count = 0 THEN
    RAISE EXCEPTION 'nothing_selected';
  END IF;

  RETURN v_count;
END;
$function$;

CREATE OR REPLACE FUNCTION workspace_submit_feedback(
  p_token text,
  p_message text,
  p_audio text,
  p_photo text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
  v_message text := nullif(trim(coalesce(p_message, '')), '');
  v_id uuid;
BEGIN
  IF v_message IS NULL AND p_audio IS NULL AND p_photo IS NULL THEN
    RAISE EXCEPTION 'empty_feedback';
  END IF;

  INSERT INTO feedback_messages (workspace_id, message, audio, photo)
  VALUES (v_workspace, v_message, p_audio, p_photo)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$;

REVOKE ALL ON FUNCTION workspace_add_item(text, text, integer, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_place_order(text, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_list_orders(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_set_order_status(text, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_delete_order(text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_copy_order(text, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_return_items(text, uuid, uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_submit_feedback(text, text, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION workspace_add_item(text, text, integer, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_place_order(text, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_list_orders(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_set_order_status(text, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_delete_order(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_copy_order(text, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_return_items(text, uuid, uuid[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_submit_feedback(text, text, text, text) TO anon, authenticated;
