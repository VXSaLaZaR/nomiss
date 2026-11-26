import { useCallback, useEffect, useState } from 'react';
import type { ActivityRecorder } from '@/lib/activity';
import { deleteStock, fetchStocks, saveStock, type StockBrand, type StockInput } from '@/lib/stocks';

export type StockLoadStatus = 'loading' | 'ready' | 'error';

export function useStocks(token: string, record: ActivityRecorder) {
  const [items, setItems] = useState<StockBrand[]>([]);
  const [status, setStatus] = useState<StockLoadStatus>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const next = await fetchStocks(token);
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
      void fetchStocks(token)
        .then((next) => {
          setItems(next);
          setStatus('ready');
        })
        .catch(() => undefined);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [load, token]);

  const save = async (id: string | null, input: StockInput) => {
    const saved = await saveStock(token, id, input);
    record({ action: 'brand_saved', subject: saved.name });
    setItems((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      const next = exists ? prev.map((item) => (item.id === saved.id ? saved : item)) : [...prev, saved];
      return next.sort((a, b) => a.name.localeCompare(b.name));
    });
  };

  const remove = async (id: string) => {
    const name = items.find((item) => item.id === id)?.name ?? '';
    await deleteStock(token, id);
    record({ action: 'brand_removed', subject: name });
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return { items, status, reload: load, save, remove };
}
