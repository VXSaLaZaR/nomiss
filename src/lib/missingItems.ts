import { getDeviceId } from '@/lib/activity';
import { supabase } from '@/lib/supabase';

export const UNITS: readonly Unit[] = ['piece', 'case', 'kilogram'];

export type Unit = 'piece' | 'case' | 'kilogram';

export function isUnit(value: unknown): value is Unit {
  return typeof value === 'string' && (UNITS as readonly string[]).includes(value);
}

export interface MissingItem {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
  created_at: string;
  photo_id: string | null;
}

export type LastItemAction = 'added' | 'quantity_changed';

export interface SharedMissingItem extends MissingItem {
  last_actor: string | null;
  last_action: LastItemAction | null;
  last_action_at: string | null;
}

export interface NewMissingItem {
  name: string;
  quantity: number;
  unit: Unit;
  photo: string | null;
}

export function isMissingItem(value: unknown): value is MissingItem {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.name === 'string' &&
    typeof row.quantity === 'number' &&
    isUnit(row.unit) &&
    typeof row.created_at === 'string' &&
    (row.photo_id === null || typeof row.photo_id === 'string')
  );
}

export function localDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isOptionalActivityField(value: unknown): boolean {
  return value === null || typeof value === 'string';
}

function isSharedMissingItem(value: unknown): value is SharedMissingItem {
  if (!isMissingItem(value)) return false;
  const row = value as unknown as Record<string, unknown>;
  return (
    isOptionalActivityField(row.last_actor) &&
    (row.last_action === null || row.last_action === 'added' || row.last_action === 'quantity_changed') &&
    isOptionalActivityField(row.last_action_at)
  );
}

export async function fetchSharedItems(token: string): Promise<SharedMissingItem[]> {
  const { data, error } = await supabase.rpc('workspace_list_items', { p_token: token });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isSharedMissingItem)) throw new Error('invalid_items_response');
  return data;
}

export async function addSharedItem(token: string, input: NewMissingItem, actor: string): Promise<SharedMissingItem> {
  const { data, error } = await supabase.rpc('workspace_add_item', {
    p_token: token,
    p_name: input.name,
    p_quantity: input.quantity,
    p_unit: input.unit,
    p_photo: input.photo,
    p_actor: actor,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (!isSharedMissingItem(data)) throw new Error('invalid_item_response');
  return data;
}

export async function placeOrder(token: string): Promise<string> {
  const { data, error } = await supabase.rpc('workspace_place_order', {
    p_token: token,
    p_order_date: localDateString(),
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('invalid_order_response');
  return data;
}

export async function setSharedItemQuantity(token: string, id: string, quantity: number, actor: string): Promise<void> {
  const { error } = await supabase.rpc('workspace_set_item_quantity', {
    p_token: token,
    p_item_id: id,
    p_quantity: quantity,
    p_actor: actor,
    p_device: getDeviceId(),
  });
  if (error) throw error;
}

export async function deleteSharedItem(token: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('workspace_delete_item', {
    p_token: token,
    p_item_id: id,
    p_device: getDeviceId(),
  });
  if (error) throw error;
}

export async function fetchProductPhoto(token: string, photoId: string): Promise<string> {
  const { data, error } = await supabase.rpc('workspace_photo', {
    p_token: token,
    p_photo_id: photoId,
  });
  if (error) throw error;
  if (typeof data !== 'string' || !data.startsWith('data:image/')) throw new Error('invalid_photo_response');
  return data;
}
