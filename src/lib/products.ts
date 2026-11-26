import { getDeviceId } from '@/lib/activity';
import { isUnit, type Unit } from '@/lib/missingItems';
import { supabase } from '@/lib/supabase';

export interface Product {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
  barcode: string | null;
  photo_id: string | null;
  created_at: string;
}

export interface ProductInput {
  name: string;
  quantity: number;
  unit: Unit;
  barcode: string;
  // null keeps the existing photo, '' clears it, a data URL replaces it.
  photo: string | null;
}

function isProduct(value: unknown): value is Product {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.name === 'string' &&
    typeof row.quantity === 'number' &&
    isUnit(row.unit) &&
    (row.barcode === null || typeof row.barcode === 'string') &&
    (row.photo_id === null || typeof row.photo_id === 'string') &&
    typeof row.created_at === 'string'
  );
}

export async function fetchProducts(token: string): Promise<Product[]> {
  const { data, error } = await supabase.rpc('products_list', { p_token: token, p_device: getDeviceId() });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isProduct)) throw new Error('invalid_products_response');
  return data;
}

export async function saveProduct(token: string, id: string | null, input: ProductInput): Promise<Product> {
  const { data, error } = await supabase.rpc('products_save', {
    p_token: token,
    p_id: id,
    p_name: input.name,
    p_quantity: input.quantity,
    p_unit: input.unit,
    p_barcode: input.barcode,
    p_photo: input.photo,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (!isProduct(data)) throw new Error('invalid_product_response');
  return data;
}

export async function deleteProduct(token: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('products_delete', {
    p_token: token,
    p_id: id,
    p_device: getDeviceId(),
  });
  if (error) throw error;
}

export function isDuplicateBarcodeError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}
