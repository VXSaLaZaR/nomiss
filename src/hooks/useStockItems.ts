import { useCallback, useEffect, useState } from 'react';
import type { ActivityRecorder } from '@/lib/activity';
import { currentNoticeActor, notifyProductChange } from '@/lib/pushNotifications';
import {
  deleteStockItem,
  fetchStockItems,
  saveStockItem,
  type StockItem,
  type StockItemInput,
} from '@/lib/stockItems';

export type StockItemLoadStatus = 'loading' | 'ready' | 'error';

export function useStockItems(token: string, record: ActivityRecorder) {
  const [items, setItems] = useState<StockItem[]>([]);
  const [status, setStatus] = useState<StockItemLoadStatus>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const next = await fetchStockItems(token);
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
      void fetchStockItems(token)
        .then((next) => {
          setItems(next);
          setStatus('ready');
        })
        .catch(() => undefined);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [load, token]);

  const save = async (id: string | null, input: StockItemInput) => {
    const saved = await saveStockItem(token, id, input);
    record({ action: 'stock_saved', subject: saved.name, quantity: saved.quantity });
    notifyProductChange({ action: id ? 'changed' : 'added', name: saved.name, actor: currentNoticeActor() });
    setItems((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      const next = exists ? prev.map((item) => (item.id === saved.id ? saved : item)) : [...prev, saved];
      return next.sort((a, b) => a.name.localeCompare(b.name));
    });
  };

  const remove = async (id: string) => {
    const name = items.find((item) => item.id === id)?.name ?? '';
    await deleteStockItem(token, id);
    record({ action: 'stock_removed', subject: name });
    notifyProductChange({ action: 'removed', name, actor: currentNoticeActor() });
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return { items, status, reload: load, save, remove };
}
