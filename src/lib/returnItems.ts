import { getDeviceId } from '@/lib/activity';
import { supabase } from '@/lib/supabase';
import {
  isMissingItem,
  type NewMissingItem,
  type SharedMissingItem,
} from '@/lib/missingItems';

export type ReturnItem = SharedMissingItem;

function isReturnItem(value: unknown): value is ReturnItem {
  if (!isMissingItem(value)) return false;
  const row = value as unknown as Record<string, unknown>;
  return (
    (row.last_actor === undefined || row.last_actor === null || typeof row.last_actor === 'string') &&
    (row.last_action === undefined ||
      row.last_action === null ||
      row.last_action === 'added' ||
      row.last_action === 'quantity_changed') &&
    (row.last_action_at === undefined || row.last_action_at === null || typeof row.last_action_at === 'string')
  );
}

export async function fetchReturnItems(token: string): Promise<ReturnItem[]> {
  const { data, error } = await supabase.rpc('return_items_list', { p_token: token });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isReturnItem)) throw new Error('invalid_return_items_response');
  return data.map((item) => ({
    ...item,
    last_actor: item.last_actor ?? null,
    last_action: item.last_action ?? null,
    last_action_at: item.last_action_at ?? null,
  }));
}

export async function addReturnItem(token: string, input: NewMissingItem, actor: string): Promise<ReturnItem> {
  const { data, error } = await supabase.rpc('return_items_add', {
    p_token: token,
    p_name: input.name,
    p_quantity: input.quantity,
    p_unit: input.unit,
    p_photo: input.photo,
    p_actor: actor,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (!isReturnItem(data)) throw new Error('invalid_return_item_response');
  return {
    ...data,
    last_actor: data.last_actor ?? actor,
    last_action: data.last_action ?? 'added',
    last_action_at: data.last_action_at ?? new Date().toISOString(),
  };
}

export async function deleteReturnItem(token: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('return_items_delete', {
    p_token: token,
    p_item_id: id,
    p_device: getDeviceId(),
  });
  if (error) throw error;
}
