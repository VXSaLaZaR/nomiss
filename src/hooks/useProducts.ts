import { useCallback, useEffect, useState } from 'react';
import { fetchProducts, deleteProduct, saveProduct, type Product, type ProductInput } from '@/lib/products';
import { currentNoticeActor, notifyProductChange } from '@/lib/pushNotifications';

export type ProductLoadStatus = 'loading' | 'ready' | 'error';

export function useProducts(token: string) {
  const [items, setItems] = useState<Product[]>([]);
  const [status, setStatus] = useState<ProductLoadStatus>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const next = await fetchProducts(token);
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
      void fetchProducts(token)
        .then((next) => {
          setItems(next);
          setStatus('ready');
        })
        .catch(() => undefined);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [load, token]);

  const save = async (id: string | null, input: ProductInput) => {
    const saved = await saveProduct(token, id, input);
    notifyProductChange({ action: id ? 'changed' : 'added', name: saved.name, actor: currentNoticeActor() });
    setItems((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      const next = exists ? prev.map((item) => (item.id === saved.id ? saved : item)) : [...prev, saved];
      return next.sort((a, b) => a.name.localeCompare(b.name));
    });
    return saved;
  };

  const remove = async (id: string) => {
    const name = items.find((item) => item.id === id)?.name ?? '';
    await deleteProduct(token, id);
    notifyProductChange({ action: 'removed', name, actor: currentNoticeActor() });
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return { items, status, reload: load, save, remove };
}
