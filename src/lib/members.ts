import { supabase } from '@/lib/supabase';

export interface Member {
  id: string;
  device_id: string;
  display_name: string;
  joined_at: string;
  last_seen_at: string;
}

function isMember(value: unknown): value is Member {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.device_id === 'string' &&
    typeof row.display_name === 'string' &&
    typeof row.joined_at === 'string' &&
    typeof row.last_seen_at === 'string'
  );
}

export async function fetchMembers(token: string): Promise<Member[]> {
  const { data, error } = await supabase.rpc('members_list', { p_token: token });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isMember)) throw new Error('invalid_members_response');
  return data;
}

export const EMPLOYEE_REMOVED_EVENT = 'nomiss-employee-removed';

export async function touchMember(token: string, deviceId: string, name: string): Promise<void> {
  const { data, error } = await supabase.rpc('members_touch', {
    p_token: token,
    p_device: deviceId,
    p_name: name,
  });
  if (error) throw error;
  if (data && typeof data === 'object' && 'removed' in data && (data as { removed?: boolean }).removed) {
    window.dispatchEvent(new Event(EMPLOYEE_REMOVED_EVENT));
  }
}

export async function removeMember(token: string, memberId: string): Promise<void> {
  const { error } = await supabase.rpc('members_remove', {
    p_token: token,
    p_member_id: memberId,
  });
  if (error) throw error;
}
