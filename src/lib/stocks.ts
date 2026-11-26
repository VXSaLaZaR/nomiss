import { getDeviceId } from '@/lib/activity';
import { supabase } from '@/lib/supabase';

export interface StockBrand {
  id: string;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
}

export interface StockInput {
  name: string;
  contact: string;
  phone: string;
  email: string;
}

function isOptionalString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isStockBrand(value: unknown): value is StockBrand {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.name === 'string' &&
    isOptionalString(row.contact_name) &&
    isOptionalString(row.phone) &&
    isOptionalString(row.email) &&
    typeof row.created_at === 'string'
  );
}

export async function fetchStocks(token: string): Promise<StockBrand[]> {
  const { data, error } = await supabase.rpc('stocks_list', { p_token: token, p_device: getDeviceId() });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isStockBrand)) throw new Error('invalid_stocks_response');
  return data;
}

export async function saveStock(token: string, id: string | null, input: StockInput): Promise<StockBrand> {
  const { data, error } = await supabase.rpc('stocks_save', {
    p_token: token,
    p_id: id,
    p_name: input.name,
    p_contact: input.contact,
    p_phone: input.phone,
    p_email: input.email,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (!isStockBrand(data)) throw new Error('invalid_stock_response');
  return data;
}

export async function deleteStock(token: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('stocks_delete', { p_token: token, p_id: id, p_device: getDeviceId() });
  if (error) throw error;
}
