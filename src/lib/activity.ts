import type { Translations } from '@/i18n/translations';
import { supabase } from '@/lib/supabase';

export const ACTIVITY_ACTIONS = [
  'item_added',
  'item_removed',
  'item_quantity_changed',
  'list_shared',
  'order_placed',
  'order_received',
  'order_deleted',
  'order_returned',
  'return_added',
  'return_removed',
  'supplier_saved',
  'supplier_removed',
  'stock_saved',
  'stock_removed',
  'brand_saved',
  'brand_removed',
] as const;

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export interface ActivityEntry {
  id: string;
  actor_name: string;
  device_id: string;
  action: ActivityAction;
  subject: string | null;
  quantity: number | null;
  created_at: string;
}

export interface ActivityDraft {
  action: ActivityAction;
  subject?: string;
  quantity?: number;
}

export type ActivityRecorder = (draft: ActivityDraft) => void;

const SUBJECT_MAX_LENGTH = 200;
const DEVICE_ID_KEY = 'nomiss:device-id';
const EMPLOYEE_NAME_KEY = 'nomiss:employee-name';
const SEEN_AT_KEY = 'nomiss:activity-seen-at';

function isActivityEntry(value: unknown): value is ActivityEntry {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.actor_name === 'string' &&
    typeof row.device_id === 'string' &&
    typeof row.action === 'string' &&
    (ACTIVITY_ACTIONS as readonly string[]).includes(row.action) &&
    (row.subject === null || typeof row.subject === 'string') &&
    (row.quantity === null || typeof row.quantity === 'number') &&
    typeof row.created_at === 'string'
  );
}

export async function fetchActivity(token: string): Promise<ActivityEntry[]> {
  const { data, error } = await supabase.rpc('activity_list', { p_token: token });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isActivityEntry)) throw new Error('invalid_activity_response');
  return data;
}

export async function recordActivity(
  token: string,
  actorName: string,
  deviceId: string,
  draft: ActivityDraft,
): Promise<void> {
  const subject = draft.subject ? draft.subject.slice(0, SUBJECT_MAX_LENGTH) : null;
  const { error } = await supabase.rpc('activity_add', {
    p_token: token,
    p_actor: actorName,
    p_device: deviceId,
    p_action: draft.action,
    p_subject: subject,
    p_quantity: draft.quantity ?? null,
  });
  if (error) throw error;
}

export function describeActivity(entry: ActivityEntry, messages: Translations['activityMessages']): string {
  return messages[entry.action]({
    actor: entry.actor_name,
    subject: entry.subject ?? '',
    quantity: entry.quantity ?? 0,
  });
}

export function getDeviceId(): string {
  const stored = localStorage.getItem(DEVICE_ID_KEY);
  if (stored) return stored;
  const created = crypto.randomUUID();
  localStorage.setItem(DEVICE_ID_KEY, created);
  return created;
}

export function readEmployeeName(): string {
  return localStorage.getItem(EMPLOYEE_NAME_KEY) ?? '';
}

export function saveEmployeeName(name: string): void {
  localStorage.setItem(EMPLOYEE_NAME_KEY, name.slice(0, 60));
}

export function readSeenAt(): string | null {
  return localStorage.getItem(SEEN_AT_KEY);
}

export function saveSeenAt(isoTime: string): void {
  localStorage.setItem(SEEN_AT_KEY, isoTime);
}
