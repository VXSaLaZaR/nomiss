import { getDeviceId } from '@/lib/activity';
import { supabase } from '@/lib/supabase';

export interface PurchaseLine {
  name: string;
  quantity: number;
  unit_price: number;
}

export interface PurchaseRecord {
  id: string;
  file_name: string;
  created_at: string;
  lines: PurchaseLine[];
}

export interface ComparedLine extends PurchaseLine {
  previousPrice: number | null;
  changePercent: number | null;
}

export interface PricePoint {
  at: string;
  price: number;
}

function isLine(value: unknown): value is PurchaseLine {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.name === 'string' && typeof row.quantity === 'number' && typeof row.unit_price === 'number';
}

function isRecord(value: unknown): value is PurchaseRecord {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.file_name === 'string' &&
    typeof row.created_at === 'string' &&
    Array.isArray(row.lines) &&
    row.lines.every(isLine)
  );
}

export function normalizePurchaseName(name: string): string {
  return name.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
}

export function compareWithHistory(lines: PurchaseLine[], history: PurchaseRecord[], before?: string): ComparedLine[] {
  const previous = new Map<string, number>();
  const ordered = history
    .filter((record) => (before ? record.created_at < before : true))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const record of ordered) {
    for (const line of record.lines) previous.set(normalizePurchaseName(line.name), line.unit_price);
  }
  return lines.map((line) => {
    const oldPrice = previous.get(normalizePurchaseName(line.name));
    if (oldPrice == null || oldPrice === 0 || line.unit_price <= 0) return { ...line, previousPrice: oldPrice ?? null, changePercent: null };
    return { ...line, previousPrice: oldPrice, changePercent: ((line.unit_price - oldPrice) / oldPrice) * 100 };
  });
}

export function priceSeries(records: PurchaseRecord[], name: string): PricePoint[] {
  const key = normalizePurchaseName(name);
  return records
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .flatMap((record) =>
      record.lines
        .filter((line) => normalizePurchaseName(line.name) === key)
        .map((line) => ({ at: record.created_at, price: line.unit_price })),
    );
}

export function purchaseNames(records: PurchaseRecord[]): string[] {
  const names = new Map<string, string>();
  for (const record of records) {
    for (const line of record.lines) {
      const key = normalizePurchaseName(line.name);
      if (!names.has(key)) names.set(key, line.name);
    }
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b, 'tr'));
}

export async function fetchPurchases(token: string): Promise<PurchaseRecord[]> {
  const { data, error } = await supabase.rpc('purchases_list', { p_token: token, p_device: getDeviceId() });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isRecord)) throw new Error('invalid_purchases_response');
  return data;
}

export async function savePurchase(token: string, fileName: string, lines: PurchaseLine[]): Promise<PurchaseRecord> {
  const { data, error } = await supabase.rpc('purchases_save', {
    p_token: token,
    p_file_name: fileName,
    p_lines: lines,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (!isRecord(data)) throw new Error('invalid_purchase_response');
  return data;
}

export async function deletePurchase(token: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('purchases_delete', { p_token: token, p_id: id, p_device: getDeviceId() });
  if (error) throw error;
}
