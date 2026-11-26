import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Archive, Loader2 } from 'lucide-react';
import { CopyOrderDialog } from '@/components/CopyOrderDialog';
import { Modal } from '@/components/Modal';
import { OrderCard } from '@/components/OrderCard';
import { ReturnItemsDialog } from '@/components/ReturnItemsDialog';
import { useLanguage } from '@/i18n/useLanguage';
import type { ActivityRecorder } from '@/lib/activity';
import type { MissingItem } from '@/lib/missingItems';
import {
  copyOrderPackage,
  deleteOrder,
  fetchOrderPackages,
  returnOrderItems,
  setOrderStatus,
  type CopyMode,
  type OrderItem,
  type OrderPackage,
  type OrderStatus,
} from '@/lib/orderPackages';

const NOTICE_MS = 4000;

interface OrdersPageProps {
  token: string;
  active: boolean;
  liveItems: MissingItem[];
  onListChanged: () => void;
  onActivity: ActivityRecorder;
  resolveActor: () => string;
  canManage: boolean;
}

type LoadStatus = 'loading' | 'ready' | 'error';
type Notice = { kind: 'success' | 'error'; text: string };

function isSameProduct(a: { name: string; unit: string }, b: { name: string; unit: string }): boolean {
  return a.name.trim().toLowerCase() === b.name.trim().toLowerCase() && a.unit === b.unit;
}

function countConflicts(items: OrderItem[], liveItems: MissingItem[]): number {
  return items.filter((item) => liveItems.some((live) => isSameProduct(live, item))).length;
}

export function OrdersPage({
  token,
  active,
  liveItems,
  onListChanged,
  onActivity,
  resolveActor,
  canManage,
}: OrdersPageProps) {
  const { t } = useLanguage();
  const [packages, setPackages] = useState<OrderPackage[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [copyTarget, setCopyTarget] = useState<OrderPackage | null>(null);
  const [returnTarget, setReturnTarget] = useState<OrderPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrderPackage | null>(null);

  const copyConflicts = useMemo(
    () => (copyTarget ? countConflicts(copyTarget.items, liveItems) : 0),
    [copyTarget, liveItems],
  );

  const load = useCallback(async () => {
    try {
      setPackages(await fetchOrderPackages(token));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [token]);

  useEffect(() => {
    if (active) load();
  }, [active, load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const runCopy = async (order: OrderPackage, mode: CopyMode) => {
    setBusyId(order.id);
    setNotice(null);
    try {
      const count = await copyOrderPackage(token, order.id, mode);
      setCopyTarget(null);
      setNotice({ kind: 'success', text: t.orderCopied(count) });
    } catch {
      setCopyTarget(null);
      setNotice({ kind: 'error', text: t.orderCopyError });
    } finally {
      setBusyId(null);
    }
  };

  const handleCopy = (order: OrderPackage) => {
    if (countConflicts(order.items, liveItems) === 0) {
      runCopy(order, 'add');
      return;
    }
    setCopyTarget(order);
  };

  const handleStatusChange = async (order: OrderPackage, nextStatus: OrderStatus) => {
    const previous = order.status;
    const previousActor = order.last_status_actor;
    const previousAt = order.last_status_at;
    const actor = resolveActor();
    const stampedAt = new Date().toISOString();
    setPackages((current) =>
      current.map((o) =>
        o.id === order.id
          ? { ...o, status: nextStatus, last_status_actor: actor, last_status_at: stampedAt }
          : o,
      ),
    );
    setNotice(null);
    try {
      await setOrderStatus(token, order.id, nextStatus, actor);
      if (nextStatus === 'received') onActivity({ action: 'order_received' });
    } catch {
      setPackages((current) =>
        current.map((o) =>
          o.id === order.id
            ? { ...o, status: previous, last_status_actor: previousActor, last_status_at: previousAt }
            : o,
        ),
      );
      setNotice({ kind: 'error', text: t.statusError });
    }
  };

  const handleDelete = async (order: OrderPackage) => {
    setBusyId(order.id);
    setNotice(null);
    try {
      await deleteOrder(token, order.id);
      onActivity({ action: 'order_deleted', subject: order.order_date });
      setPackages((current) => current.filter((o) => o.id !== order.id));
      setDeleteTarget(null);
      if (expandedId === order.id) setExpandedId(null);
    } catch {
      setDeleteTarget(null);
      setNotice({ kind: 'error', text: t.deleteOrderError });
    } finally {
      setBusyId(null);
    }
  };

  const handleReturn = async (order: OrderPackage, itemIds: string[]) => {
    setBusyId(order.id);
    setNotice(null);
    try {
      const count = await returnOrderItems(token, order.id, itemIds, resolveActor());
      onActivity({ action: 'order_returned', quantity: count });
      const returnedAt = new Date().toISOString();
      const marked = new Set(itemIds);
      setPackages((current) =>
        current.map((o) =>
          o.id === order.id
            ? {
                ...o,
                items: o.items.map((item) =>
                  marked.has(item.id) && !item.returned_at ? { ...item, returned_at: returnedAt } : item,
                ),
              }
            : o,
        ),
      );
      setReturnTarget(null);
      setNotice({ kind: 'success', text: t.returnSuccess(count) });
      onListChanged();
    } catch {
      setReturnTarget(null);
      setNotice({ kind: 'error', text: t.returnError });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden">
      <header className="shrink-0 px-1">
        <h2 className="text-base font-semibold leading-tight text-ink">{t.ordersTitle}</h2>
        <p className="page-subtitle mt-0.5 truncate text-xs text-muted">{t.ordersSubtitle}</p>
      </header>

      {notice && (
        <div
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`animate-fade-in-up flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${
            notice.kind === 'error'
              ? 'border-danger/30 bg-danger-bg/70 text-danger'
              : 'border-success/40 bg-success/15 text-success'
          }`}
        >
          {notice.kind === 'error' && <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />}
          <span>{notice.text}</span>
        </div>
      )}

      {status === 'loading' && (
        <div className="glass-card mt-2 flex min-h-0 flex-1 items-center justify-center gap-3 px-6 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        </div>
      )}

      {status === 'error' && (
        <div role="alert" className="glass-card animate-fade-in-up px-6 py-10 text-center text-sm text-danger">
          {t.ordersLoadError}
        </div>
      )}

      {status === 'ready' && packages.length === 0 && (
        <div className="glass-card mt-2 flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <Archive className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-ink">{t.ordersEmptyTitle}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{t.ordersEmptyText}</p>
          </div>
        </div>
      )}

      {status === 'ready' && packages.length > 0 && (
        <div className="mt-2 min-h-0 flex-1 space-y-2 overflow-hidden">
          {packages.map((order) => (
            <div key={order.id} className="animate-fade-in-up">
              <OrderCard
                order={order}
                token={token}
                busy={busyId === order.id}
                expanded={expandedId === order.id}
                onToggle={() => setExpandedId((current) => (current === order.id ? null : order.id))}
                canManage={canManage}
                onStatusChange={(nextStatus) => handleStatusChange(order, nextStatus)}
                onCopy={() => handleCopy(order)}
                onReturn={() => setReturnTarget(order)}
                onDelete={() => setDeleteTarget(order)}
              />
            </div>
          ))}
        </div>
      )}

      {copyTarget && (
        <CopyOrderDialog
          conflictCount={copyConflicts}
          busy={busyId === copyTarget.id}
          onChoose={(mode) => runCopy(copyTarget, mode)}
          onClose={() => setCopyTarget(null)}
        />
      )}

      {returnTarget && (
        <ReturnItemsDialog
          token={token}
          order={returnTarget}
          busy={busyId === returnTarget.id}
          onSubmit={(itemIds) => handleReturn(returnTarget, itemIds)}
          onClose={() => setReturnTarget(null)}
        />
      )}

      {deleteTarget && (
        <Modal title={t.deleteOrder} onClose={() => setDeleteTarget(null)}>
          <p className="text-sm leading-relaxed text-muted">{t.deleteOrderConfirm}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setDeleteTarget(null)} className="btn-secondary">
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={() => handleDelete(deleteTarget)}
              disabled={busyId === deleteTarget.id}
              className="btn-primary bg-danger text-white"
            >
              {t.deleteOrder}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
