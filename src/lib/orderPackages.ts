import { getDeviceId } from '@/lib/activity';
import { supabase } from '@/lib/supabase';
import { isUnit, type Unit } from '@/lib/missingItems';

export type OrderStatus = 'ordered' | 'received';
export type CopyMode = 'add' | 'replace';

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
  photo_id: string | null;
  returned_at: string | null;
}

export interface OrderPackage {
  id: string;
  order_date: string;
  status: OrderStatus;
  created_at: string;
  last_status_actor: string | null;
  last_status_at: string | null;
  items: OrderItem[];
}

const ORDER_STATUSES: readonly OrderStatus[] = ['ordered', 'received'];

function isOrderItem(value: unknown): value is OrderItem {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.name === 'string' &&
    typeof row.quantity === 'number' &&
    isUnit(row.unit) &&
    (row.photo_id === null || typeof row.photo_id === 'string') &&
    (row.returned_at === null || typeof row.returned_at === 'string')
  );
}

function isOrderPackage(value: unknown): value is OrderPackage {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.order_date === 'string' &&
    typeof row.status === 'string' &&
    ORDER_STATUSES.includes(row.status as OrderStatus) &&
    typeof row.created_at === 'string' &&
    (row.last_status_actor === undefined || row.last_status_actor === null || typeof row.last_status_actor === 'string') &&
    (row.last_status_at === undefined || row.last_status_at === null || typeof row.last_status_at === 'string') &&
    Array.isArray(row.items) &&
    row.items.every(isOrderItem)
  );
}

function withOrderStamps(order: OrderPackage): OrderPackage {
  return {
    ...order,
    last_status_actor: order.last_status_actor ?? null,
    last_status_at: order.last_status_at ?? null,
  };
}

export async function fetchOrderPackages(token: string): Promise<OrderPackage[]> {
  const { data, error } = await supabase.rpc('workspace_list_orders', { p_token: token });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isOrderPackage)) throw new Error('invalid_orders_response');
  return data.map(withOrderStamps);
}

export async function setOrderStatus(
  token: string,
  orderId: string,
  status: OrderStatus,
  actor: string,
): Promise<void> {
  const { error } = await supabase.rpc('workspace_set_order_status', {
    p_token: token,
    p_order_id: orderId,
    p_status: status,
    p_actor: actor,
    p_device: getDeviceId(),
  });
  if (error) throw error;
}

export async function deleteOrder(token: string, orderId: string): Promise<void> {
  const { error } = await supabase.rpc('workspace_delete_order', { p_token: token, p_order_id: orderId, p_device: getDeviceId() });
  if (error) throw error;
}

export async function copyOrderPackage(token: string, orderId: string, mode: CopyMode): Promise<number> {
  const { data, error } = await supabase.rpc('workspace_copy_order', {
    p_token: token,
    p_order_id: orderId,
    p_mode: mode,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (typeof data !== 'number') throw new Error('invalid_copy_response');
  return data;
}

export async function returnOrderItems(
  token: string,
  orderId: string,
  itemIds: string[],
  actor: string,
): Promise<number> {
  const { data, error } = await supabase.rpc('workspace_return_items', {
    p_token: token,
    p_order_id: orderId,
    p_item_ids: itemIds,
    p_actor: actor,
    p_device: getDeviceId(),
  });
  if (error) throw error;
  if (typeof data !== 'number') throw new Error('invalid_return_response');
  return data;
}
