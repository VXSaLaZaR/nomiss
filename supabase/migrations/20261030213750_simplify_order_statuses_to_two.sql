/*
# Simplify order statuses to two

1. Changed data
- Orders previously marked `completed` become `received` so no order is left with a removed status.

2. Modified constraints
- `order_packages.status` now accepts only `ordered` (Sipariş Beklemede) and `received` (Teslim Alındı).

3. Modified functions
- `workspace_set_order_status` validates against the same two values.

4. Security
- No grant or policy changes. The function keeps its existing token-validated access.

Notes:
- The migration is safe to re-run.
*/

UPDATE order_packages SET status = 'received' WHERE status = 'completed';

ALTER TABLE order_packages DROP CONSTRAINT IF EXISTS order_packages_status_check;
ALTER TABLE order_packages ADD CONSTRAINT order_packages_status_check CHECK (status IN ('ordered', 'received'));

CREATE OR REPLACE FUNCTION public.workspace_set_order_status(p_token text, p_order_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_workspace uuid := workspace_id_for_token(p_token);
BEGIN
IF p_status IS NULL OR p_status NOT IN ('ordered', 'received') THEN
RAISE EXCEPTION 'invalid_status';
END IF;

UPDATE order_packages SET status = p_status
WHERE id = p_order_id AND workspace_id = v_workspace;

IF NOT FOUND THEN
RAISE EXCEPTION 'order_not_found';
END IF;
END;
$function$;
