import { useCallback, useEffect, useState } from 'react';
import type { ActivityRecorder } from '@/lib/activity';
import { notifyProductChange } from '@/lib/pushNotifications';
import type { NewMissingItem } from '@/lib/missingItems';
import {
  addReturnItem,
  deleteReturnItem,
  fetchReturnItems,
  type ReturnItem,
} from '@/lib/returnItems';

export type ReturnLoadStatus = 'loading' | 'ready' | 'error';

export function useReturnItems(token: string, record: ActivityRecorder, resolveActor: () => string) {
  const [items, setItems] = useState<ReturnItem[]>([]);
  const [status, setStatus] = useState<ReturnLoadStatus>('loading');
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(() => new Set());

  const load = useCallback(async () => {
    try {
      const next = await fetchReturnItems(token);
      setItems(next);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [token]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void fetchReturnItems(token)
        .then((next) => {
          setItems(next);
          setStatus('ready');
        })
        .catch(() => undefined);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [load, token]);

  const addItem = async (input: NewMissingItem) => {
    const item = await addReturnItem(token, input, resolveActor());
    record({ action: 'return_added', subject: item.name, quantity: item.quantity });
    notifyProductChange({ action: 'added', name: item.name, actor: resolveActor() });
    setItems((prev) => [...prev, item]);
  };

  const removeItem = async (id: string) => {
    const name = items.find((item) => item.id === id)?.name ?? '';
    setDeleteFailed(false);
    setBusyIds((prev) => new Set(prev).add(id));
    try {
      await deleteReturnItem(token, id);
      record({ action: 'return_removed', subject: name });
      notifyProductChange({ action: 'removed', name, actor: resolveActor() });
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setDeleteFailed(true);
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const dismissDeleteError = () => setDeleteFailed(false);

  return {
    items,
    status,
    deleteFailed,
    busyIds,
    addItem,
    removeItem,
    dismissDeleteError,
  };
}
