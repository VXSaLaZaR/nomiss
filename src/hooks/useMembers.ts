import { useCallback, useEffect, useState } from 'react';
import { fetchMembers, touchMember, type Member } from '@/lib/members';
import { notifyPlanLimit } from '@/lib/plan';

export type MemberLoadStatus = 'loading' | 'ready' | 'error';

const PRESENCE_INTERVAL_MS = 60_000;

export function useMembers(token: string) {
  const [items, setItems] = useState<Member[]>([]);
  const [status, setStatus] = useState<MemberLoadStatus>('loading');

  const load = useCallback(async () => {
    setStatus((current) => (current === 'ready' ? current : 'loading'));
    try {
      setItems(await fetchMembers(token));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  return { items, status, reload: load };
}

export function useMemberPresence(token: string | null, deviceId: string, resolveName: () => string) {
  useEffect(() => {
    if (!token) return;
    const touch = () => {
      touchMember(token, deviceId, resolveName()).catch((error: unknown) => {
        const message =
          error instanceof Error
            ? error.message
            : error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
              ? error.message
              : '';
        if (message.includes('plan_limit')) notifyPlanLimit();
        else console.error('Presence could not be recorded', error);
      });
    };
    touch();
    const timer = window.setInterval(touch, PRESENCE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [token, deviceId, resolveName]);
}
