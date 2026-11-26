import { useEffect, useRef, useState } from 'react';
import type { ActivityRecorder } from '@/lib/activity';
import { notifyProductChange } from '@/lib/pushNotifications';
import {
  addSharedItem,
  deleteSharedItem,
  fetchSharedItems,
  placeOrder,
  setSharedItemQuantity,
  type NewMissingItem,
  type SharedMissingItem,
} from '@/lib/missingItems';

export type LoadErrorKind = 'load' | 'invite';
export type ActionErrorKind = 'save' | 'delete';

const POLL_INTERVAL_MS = 2000;
const EXIT_ANIMATION_MS = 520;

function errorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message;
  }
  return '';
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function useSharedItems(token: string | null, record: ActivityRecorder, resolveActor: () => string) {
  const [items, setItems] = useState<SharedMissingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadErrorKind | null>(null);
  const [actionError, setActionError] = useState<ActionErrorKind | null>(null);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(() => new Set());
  const [leavingIds, setLeavingIds] = useState<ReadonlySet<string>>(() => new Set());
  const busyRef = useRef<Set<string>>(new Set());
  const refreshRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (!token) return;

    let active = true;
    setItems([]);
    setLoading(true);
    setLoadError(null);
    setActionError(null);

    const refresh = async () => {
      if (busyRef.current.size > 0 || document.hidden) return;
      try {
        const next = await fetchSharedItems(token);
        if (!active) return;
        setItems((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
        setLoadError(null);
      } catch (err) {
        if (!active) return;
        setLoadError(errorMessage(err).includes('invalid_invite') ? 'invite' : 'load');
      } finally {
        if (active) setLoading(false);
      }
    };

    refreshRef.current = refresh;
    refresh();
    const timer = window.setInterval(refresh, POLL_INTERVAL_MS);
    const handleVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      active = false;
      refreshRef.current = null;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, [token]);

  const setBusy = (id: string, busy: boolean) => {
    if (busy) busyRef.current.add(id);
    else busyRef.current.delete(id);
    setBusyIds(new Set(busyRef.current));
  };

  const addItem = async (input: NewMissingItem) => {
    if (!token) throw new Error('not_connected');
    const item = await addSharedItem(token, input, resolveActor());
    record({ action: 'item_added', subject: item.name, quantity: item.quantity });
    notifyProductChange({ action: 'added', name: item.name, actor: resolveActor() });
    setItems((prev) => (prev.some((existing) => existing.id === item.id) ? prev : [...prev, item]));
  };

  const changeQuantity = async (id: string, quantity: number) => {
    if (!token || quantity < 1 || busyRef.current.has(id)) return;
    const current = items.find((item) => item.id === id);
    if (!current) return;

    const previousQuantity = current.quantity;
    setActionError(null);
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, quantity } : item)));
    setBusy(id, true);
    try {
      const actor = resolveActor();
      await setSharedItemQuantity(token, id, quantity, actor);
      record({ action: 'item_quantity_changed', subject: current.name, quantity });
      notifyProductChange({ action: 'changed', name: current.name, actor });
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, last_actor: actor, last_action: 'quantity_changed', last_action_at: new Date().toISOString() }
            : item,
        ),
      );
    } catch {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, quantity: previousQuantity } : item))
      );
      setActionError('save');
    } finally {
      setBusy(id, false);
    }
  };

  const removeItem = async (id: string) => {
    if (!token || busyRef.current.has(id)) return;
    const name = items.find((item) => item.id === id)?.name ?? '';
    setActionError(null);
    setBusy(id, true);
    setLeavingIds((prev) => new Set(prev).add(id));
    try {
      await Promise.all([deleteSharedItem(token, id), wait(EXIT_ANIMATION_MS)]);
      setItems((prev) => prev.filter((item) => item.id !== id));
      record({ action: 'item_removed', subject: name });
      notifyProductChange({ action: 'removed', name, actor: resolveActor() });
    } catch {
      setActionError('delete');
    } finally {
      setLeavingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setBusy(id, false);
    }
  };

  const submitOrder = async () => {
    if (!token) throw new Error('not_connected');
    const count = items.length;
    await placeOrder(token);
    record({ action: 'order_placed', quantity: count });
    setItems([]);
    void refreshRef.current?.();
  };

  const dismissActionError = () => setActionError(null);

  const reload = () => {
    void refreshRef.current?.();
  };

  return {
    reload,
    items: token ? items : [],
    loading: token ? loading : false,
    loadError: token ? loadError : null,
    actionError,
    busyIds,
    leavingIds,
    addItem,
    submitOrder,
    changeQuantity,
    removeItem,
    dismissActionError,
  };
}

export type SharedItems = ReturnType<typeof useSharedItems>;
