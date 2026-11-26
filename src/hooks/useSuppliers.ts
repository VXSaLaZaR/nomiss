import { useCallback, useEffect, useState } from 'react';
import type { ActivityRecorder } from '@/lib/activity';
import {
  deleteSupplier,
  fetchSuppliers,
  saveSupplier,
  type Supplier,
  type SupplierInput,
} from '@/lib/suppliers';

export type SupplierLoadStatus = 'loading' | 'ready' | 'error';

export function useSuppliers(token: string, record: ActivityRecorder) {
  const [items, setItems] = useState<Supplier[]>([]);
  const [status, setStatus] = useState<SupplierLoadStatus>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const next = await fetchSuppliers(token);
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
      void fetchSuppliers(token)
        .then((next) => {
          setItems(next);
          setStatus('ready');
        })
        .catch(() => undefined);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [load, token]);

  const save = async (id: string | null, input: SupplierInput) => {
    const saved = await saveSupplier(token, id, input);
    record({ action: 'supplier_saved', subject: saved.name });
    setItems((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      const next = exists ? prev.map((item) => (item.id === saved.id ? saved : item)) : [...prev, saved];
      return next.sort((a, b) => a.name.localeCompare(b.name));
    });
  };

  const remove = async (id: string) => {
    const name = items.find((item) => item.id === id)?.name ?? '';
    await deleteSupplier(token, id);
    record({ action: 'supplier_removed', subject: name });
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return { items, status, reload: load, save, remove };
}
