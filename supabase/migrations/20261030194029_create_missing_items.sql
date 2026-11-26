/*
# Create missing_items table (Eksik Yok shopping list)

1. New Tables
- `missing_items`
  - `id` (uuid, primary key)
  - `name` (text, required) - product name entered by the shopkeeper
  - `quantity` (integer, required, must be at least 1)
  - `unit` (text, required) - either 'piece' (adet) or 'case' (koli)
  - `created_at` (timestamptz)

2. Security
- Row level security enabled on `missing_items`.
- No sign-in in this app, so the anon key reads and writes the shared list: policies target `anon` and `authenticated`.
- Grants limited to SELECT, INSERT, UPDATE, DELETE for those two roles.

3. Notes
- Quantity and unit are constrained at the database level so invalid values cannot be stored.
*/

CREATE TABLE IF NOT EXISTS missing_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 200),
  quantity integer NOT NULL CHECK (quantity >= 1 AND quantity <= 100000),
  unit text NOT NULL CHECK (unit IN ('piece', 'case')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS missing_items_created_at_idx ON missing_items (created_at DESC);

ALTER TABLE missing_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON missing_items TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_missing_items" ON missing_items;
CREATE POLICY "anon_select_missing_items" ON missing_items FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_missing_items" ON missing_items;
CREATE POLICY "anon_insert_missing_items" ON missing_items FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_missing_items" ON missing_items;
CREATE POLICY "anon_update_missing_items" ON missing_items FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_missing_items" ON missing_items;
CREATE POLICY "anon_delete_missing_items" ON missing_items FOR DELETE
  TO anon, authenticated USING (true);
