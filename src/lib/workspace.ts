import { supabase } from '@/lib/supabase';

export interface Workspace {
  id: string;
  invite_token: string;
}

function isWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string' && typeof row.invite_token === 'string';
}

export async function getOrCreateWorkspace(): Promise<Workspace> {
  const { data, error } = await supabase.rpc('get_or_create_workspace');
  if (error) throw error;
  if (!isWorkspace(data)) throw new Error('invalid_workspace_response');
  return data;
}

export async function rotateInviteToken(): Promise<string> {
  const { data, error } = await supabase.rpc('rotate_invite_token');
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('invalid_token_response');
  return data;
}
