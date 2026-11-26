import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export const ACCESS_MODULES = ['products', 'suppliers', 'stocks', 'brands', 'purchases', 'list', 'returns', 'orders'] as const;
export type AccessModule = (typeof ACCESS_MODULES)[number];

export interface AccessGrant {
  member_id: string;
  view_only: boolean;
  modules: Record<AccessModule, boolean>;
}

export const openViewGrant = (): AccessGrant => ({
  member_id: '',
  view_only: true,
  modules: { products: true, suppliers: true, stocks: true, brands: true, purchases: true, list: true, returns: true, orders: true },
});

function isGrant(value: unknown): value is AccessGrant {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  const modules = row.modules;
  if (!modules || typeof modules !== 'object') return false;
  const flags = modules as Record<string, unknown>;
  return (
    typeof row.member_id === 'string' &&
    typeof row.view_only === 'boolean' &&
    ACCESS_MODULES.every((module) => typeof flags[module] === 'boolean')
  );
}

export async function fetchAccessList(token: string): Promise<AccessGrant[]> {
  const { data, error } = await supabase.rpc('access_list', { p_token: token });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isGrant)) throw new Error('invalid_access_response');
  return data;
}

export async function saveAccess(token: string, grant: AccessGrant): Promise<AccessGrant> {
  const { data, error } = await supabase.rpc('access_save', {
    p_token: token,
    p_member_id: grant.member_id,
    p_view_only: grant.view_only,
    p_modules: grant.modules,
  });
  if (error) throw error;
  if (!isGrant(data)) throw new Error('invalid_access_response');
  return data;
}

export async function fetchMyAccess(token: string, deviceId: string): Promise<AccessGrant> {
  const { data, error } = await supabase.rpc('access_mine', { p_token: token, p_device: deviceId });
  if (error) throw error;
  if (!isGrant(data)) throw new Error('invalid_access_response');
  return data;
}

export function useMyAccess(token: string | null, deviceId: string, enabled: boolean) {
  const [grant, setGrant] = useState<AccessGrant>(openViewGrant);
  const [ready, setReady] = useState(!enabled);

  useEffect(() => {
    if (!enabled || !token) {
      setGrant(openViewGrant());
      setReady(true);
      return;
    }
    let stopped = false;
    const load = async () => {
      try {
        if (document.hidden) return;
        const next = await fetchMyAccess(token, deviceId);
        if (!stopped) setGrant((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
      } catch {
        if (!stopped) setGrant(openViewGrant());
      } finally {
        if (!stopped) setReady(true);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 2000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [token, deviceId, enabled]);

  return { grant, ready };
}
