import { Check, ChevronDown, Copy, Trash2, Undo2 } from 'lucide-react';
import { ProductThumb } from '@/components/ProductThumb';
import { languageLocale } from '@/i18n/languages';
import type { Language } from '@/i18n/translations';
import { useLanguage } from '@/i18n/useLanguage';
import { formatDateTime } from '@/lib/formatTime';
import type { OrderPackage, OrderStatus } from '@/lib/orderPackages';

const ORDER_STATUSES: readonly OrderStatus[] = ['ordered', 'received'];

function formatOrderDate(orderDate: string, language: Language): string {
  return new Date(`${orderDate}T00:00:00`).toLocaleDateString(languageLocale(language), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatOrderTime(createdAt: string, language: Language): string {
  return new Date(createdAt).toLocaleTimeString(languageLocale(language), {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  ordered: 'bg-info/15 text-info border-info/40',
  received: 'bg-success/15 text-success border-success/40',
};

function useStatusLabel() {
  const { t } = useLanguage();
  return (status: OrderStatus) =>
    status === 'ordered' ? t.statusOrdered : t.statusReceived;
}

interface OrderCardProps {
  order: OrderPackage;
  token: string;
  busy: boolean;
  expanded: boolean;
  onToggle: () => void;
  onStatusChange: (status: OrderStatus) => void;
  onCopy: () => void;
  onReturn: () => void;
  onDelete: () => void;
  canManage: boolean;
}

export function OrderCard({
  order,
  token,
  busy,
  expanded,
  onToggle,
  onStatusChange,
  onCopy,
  onReturn,
  onDelete,
  canManage,
}: OrderCardProps) {
  const { t, language } = useLanguage();
  const statusLabel = useStatusLabel();
  const missingItems = order.items.filter((item) => item.returned_at);
  const hasMissing = missingItems.length > 0;

  return (
    <article className="glass-card p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold leading-tight text-ink">
            {t.orderTitle(formatOrderDate(order.order_date, language))}
          </h3>
          <p className="mt-1 text-xs text-muted">
            {formatOrderTime(order.created_at, language)} · {t.itemCount(order.items.length)}
          </p>
          {order.last_status_actor && order.last_status_at && (
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              {t.orderStatusStamp(order.last_status_actor, formatDateTime(order.last_status_at, language))}
            </p>
          )}
        </div>
        <span
          className={`animate-pop inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLE[order.status]}`}
        >
          {statusLabel(order.status)}
          {hasMissing && <MissingBang label={t.orderMissingWarning} />}
        </span>
      </header>

      {hasMissing && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-warning/40 bg-warning/15 px-3 py-3 text-warning"
        >
          <p className="flex items-center gap-2 text-xs font-semibold">
            <MissingBang label={t.orderMissingWarning} />
            {t.orderMissingWarning}
          </p>
          <ul className="mt-2 space-y-1 text-xs leading-relaxed">
            {missingItems.map((item) => (
              <li key={item.id}>
                {item.name} — {item.quantity} {t.units[item.unit]}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={onToggle} aria-expanded={expanded} className="btn-secondary px-3 py-2 text-xs">
          {expanded ? t.inspectHide : t.inspectOrder}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-700 ease-out ${expanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {canManage && (
          <>
            <button type="button" onClick={onReturn} disabled={busy} className="btn-secondary px-3 py-2 text-xs">
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.returnButton}
            </button>
            <button type="button" onClick={onCopy} disabled={busy} className="btn-primary px-3 py-2 text-xs">
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {t.repeatOrder}
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="btn-secondary px-3 py-2 text-xs hover:border-danger/50 hover:text-danger"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.deleteOrder}
            </button>
          </>
        )}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-700 ease-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-5 border-t border-line/50 pt-5">
            {canManage && <p className="field-label">{t.statusLabel}</p>}
            {canManage && <div className="grid grid-cols-2 gap-2">
              {ORDER_STATUSES.map((status) => {
                const active = order.status === status;
                const warnReceived = status === 'received' && hasMissing;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onStatusChange(status)}
                    disabled={busy || active}
                    aria-pressed={active}
                    className={`relative inline-flex items-center justify-center gap-1.5 rounded-2xl border px-2 py-2 text-xs transition-colors duration-500 disabled:cursor-default ${
                      active ? `${STATUS_STYLE[status]} font-semibold` : 'border-line/60 text-muted hover:text-ink'
                    } ${warnReceived && !active ? 'border-warning/50' : ''}`}
                  >
                    {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    {statusLabel(status)}
                    {warnReceived && <MissingBang label={t.orderMissingWarning} />}
                  </button>
                );
              })}
            </div>}

            <ul className="mt-5 space-y-2">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-line/50 bg-ink/5 px-3 py-2"
                >
                  <ProductThumb token={token} photoId={item.photo_id} alt={item.name} size="h-10 w-10" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{item.name}</span>
                  {item.returned_at && (
                    <span className="shrink-0 rounded-full border border-warning/40 bg-warning/15 px-2 py-0.5 text-[11px] font-semibold text-warning">
                      {t.returnedBadge}
                    </span>
                  )}
                  <span className="text-sm tabular-nums text-muted">
                    {item.quantity} {t.units[item.unit]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  );
}

function MissingBang({ label }: { label: string }) {
  return (
    <span
      title={label}
      aria-label={label}
      className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-warning text-[11px] font-black text-black shadow-sm"
    >
      !
    </span>
  );
}
