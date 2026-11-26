import { getDeviceId } from '@/lib/activity';
import { isUnit, type Unit } from '@/lib/missingItems';
import { supabase } from '@/lib/supabase';

export interface StockItem {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
  photo_id: string | null;
  created_at: string;
}

export interface StockItemInput {
  name: string;
  quantity: number;
  unit: Unit;
  photo: string | null;
}

function isStockItem(value: unknown): value is StockItem {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.name === 'string' &&
    typeof row.quantity === 'number' &&
    isUnit(row.unit) &&
    (row.photo_id === null || typeof row.photo_id === 'string') &&
    typeof row.created_at === 'string'
  );
}

export async function fetchStockItems(token: string): Promise<StockItem[]> {
  const { data, error } = await supabase.rpc('stock_items_list', { p_token: token, p_device: getDeviceId() });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isStockItem)) throw new Error('invalid_stock_items_response');
  return data;
}

export async function saveStockItem(token: string, id: string | null, input: StockItemInput): Promise<StockItem> {
  const { data, error } = await supabase.rpc('stock_items_save', {
    p_token: token,
    p_id: id,
    p_name: input.name,
    p_quantity: input.quantity,
    p_unit: input.unit,
    p_photo: input.photo,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (!isStockItem(data)) throw new Error('invalid_stock_item_response');
  return data;
}

export async function deleteStockItem(token: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('stock_items_delete', { p_token: token, p_id: id, p_device: getDeviceId() });
  if (error) throw error;
}
