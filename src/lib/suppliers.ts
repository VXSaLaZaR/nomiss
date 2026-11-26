import { getDeviceId } from '@/lib/activity';
import { supabase } from '@/lib/supabase';

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
}

export interface SupplierInput {
  name: string;
  phone: string;
  email: string;
  notes: string;
}

function isOptionalString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isSupplier(value: unknown): value is Supplier {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.name === 'string' &&
    isOptionalString(row.phone) &&
    isOptionalString(row.email) &&
    isOptionalString(row.notes) &&
    typeof row.created_at === 'string'
  );
}

export async function fetchSuppliers(token: string): Promise<Supplier[]> {
  const { data, error } = await supabase.rpc('suppliers_list', { p_token: token, p_device: getDeviceId() });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isSupplier)) throw new Error('invalid_suppliers_response');
  return data;
}

export async function saveSupplier(token: string, id: string | null, input: SupplierInput): Promise<Supplier> {
  const { data, error } = await supabase.rpc('suppliers_save', {
    p_token: token,
    p_id: id,
    p_name: input.name,
    p_phone: input.phone,
    p_email: input.email,
    p_notes: input.notes,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (!isSupplier(data)) throw new Error('invalid_supplier_response');
  return data;
}

export async function deleteSupplier(token: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('suppliers_delete', {
    p_token: token,
    p_item_id: id,
    p_device: getDeviceId(),
  });
  if (error) throw error;
}
