/*
# Product photos, daily order packages and order copy

1. New Tables
- `product_photos`: compressed product photo images (stored as JPEG data), scoped to a workspace.
- `order_packages`: one package per workspace per calendar day (for example "30 Ekim 2026 Siparişi"). Holds the date only; the title is built by the app.
- `order_package_items`: snapshot of every product added on that day (name, quantity, unit, optional photo). Snapshots stay even if the product is later removed from the live list.

2. Modified Tables
- `missing_items`: new optional `photo_id` column linking to `product_photos`.

3. Functions
- `workspace_add_item` now takes an optional photo and the order date. It also records the item in that day's order package. The old 4-argument version is removed.
- `workspace_photo` returns a photo for a product, scoped to the workspace.
- `workspace_list_orders` returns all order packages with their items (no photo data, to keep the payload small).
- `workspace_copy_order` copies every item of a past order into the live list and into today's package.
- `order_package_for_day` is an internal helper that finds or creates the package for a day.

4. Security
- RLS enabled on all new tables with no policies and no direct grants, matching the existing design. Access happens only through token-validated SECURITY DEFINER functions.
- Public functions are granted to anon and authenticated only, as the existing workspace functions are. The internal helper is not callable by any client role.

5. Notes
- Photos are limited to about 400 KB of text after the app compresses them.
- Quantity changes to a live item are not written back to past order snapshots, so history always shows what was added on that day.
*/

CREATE TABLE IF NOT EXISTS product_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  data text NOT NULL CHECK (data LIKE 'data:image/jpeg;base64,%' AND char_length(data) <= 400000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS product_photos_workspace_idx ON product_photos (workspace_id);

ALTER TABLE product_photos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON product_photos FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS order_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  order_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT order_packages_workspace_day_key UNIQUE (workspace_id, order_date)
);

ALTER TABLE order_packages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON order_packages FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS order_package_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id uuid NOT NULL REFERENCES order_packages(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
  unit text NOT NULL CHECK (unit IN ('piece', 'case')),
  photo_id uuid REFERENCES product_photos(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_package_items_package_idx ON order_package_items (package_id, created_at);

ALTER TABLE order_package_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON order_package_items FROM anon, authenticated;

ALTER TABLE missing_items ADD COLUMN IF NOT EXISTS photo_id uuid REFERENCES product_photos(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION order_package_for_day(p_workspace uuid, p_date date)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_package uuid;
BEGIN
  INSERT INTO order_packages (workspace_id, order_date)
  VALUES (p_workspace, p_date)
  ON CONFLICT (workspace_id, order_date) DO NOTHING;

  SELECT id INTO v_package
  FROM order_packages
  WHERE workspace_id = p_workspace AND order_date = p_date;

  RETURN v_package;
END;
$function$;

REVOKE ALL ON FUNCTION order_package_for_day(uuid, date) FROM PUBLIC, anon, authenticated;

DROP FUNCTION IF EXISTS workspace_add_item(text, text, integer, text);

CREATE OR REPLACE FUNCTION workspace_add_item(
  p_token text,
  p_name text,
  p_quantity integer,
  p_unit text,
  p_photo text,
  p_order_date date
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
  v_package uuid;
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
  IF p_order_date IS NULL THEN
    RAISE EXCEPTION 'invalid_order_date';
  END IF;

  IF p_photo IS NOT NULL THEN
    INSERT INTO product_photos (workspace_id, data)
    VALUES (v_workspace, p_photo)
    RETURNING id INTO v_photo;
  END IF;

  INSERT INTO missing_items (workspace_id, name, quantity, unit, photo_id)
  VALUES (v_workspace, trim(p_name), p_quantity, p_unit, v_photo)
  RETURNING * INTO v_row;

  v_package := order_package_for_day(v_workspace, p_order_date);

  INSERT INTO order_package_items (package_id, name, quantity, unit, photo_id)
  VALUES (v_package, v_row.name, v_row.quantity, v_row.unit, v_row.photo_id);

  RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION workspace_photo(p_token text, p_photo_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
  v_data text;
BEGIN
  SELECT data INTO v_data
  FROM product_photos
  WHERE id = p_photo_id AND workspace_id = v_workspace;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'photo_not_found';
  END IF;

  RETURN v_data;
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
  SELECT coalesce(jsonb_agg(pkg ORDER BY pkg.order_date DESC), '[]'::jsonb)
  INTO v_result
  FROM (
    SELECT
      p.id,
      p.order_date,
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

CREATE OR REPLACE FUNCTION workspace_copy_order(p_token text, p_order_id uuid, p_order_date date)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_workspace uuid := workspace_id_for_token(p_token);
  v_today uuid;
  v_count integer := 0;
  r record;
BEGIN
  IF p_order_date IS NULL THEN
    RAISE EXCEPTION 'invalid_order_date';
  END IF;

  PERFORM 1 FROM order_packages WHERE id = p_order_id AND workspace_id = v_workspace;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'order_not_found';
  END IF;

  v_today := order_package_for_day(v_workspace, p_order_date);

  FOR r IN
    SELECT name, quantity, unit, photo_id
    FROM order_package_items
    WHERE package_id = p_order_id
    ORDER BY created_at
  LOOP
    INSERT INTO missing_items (workspace_id, name, quantity, unit, photo_id)
    VALUES (v_workspace, r.name, r.quantity, r.unit, r.photo_id);

    INSERT INTO order_package_items (package_id, name, quantity, unit, photo_id)
    VALUES (v_today, r.name, r.quantity, r.unit, r.photo_id);

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$function$;

REVOKE ALL ON FUNCTION workspace_add_item(text, text, integer, text, text, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_photo(text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_list_orders(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION workspace_copy_order(text, uuid, date) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION workspace_add_item(text, text, integer, text, text, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_photo(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_list_orders(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION workspace_copy_order(text, uuid, date) TO anon, authenticated;
