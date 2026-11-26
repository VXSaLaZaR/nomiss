import { ClipboardList, Minus, PackageOpen, Plus, Search, Share2, Trash2 } from 'lucide-react';
import { ItemStamp } from '@/components/ItemStamp';
import { ProductThumb } from '@/components/ProductThumb';
import type { SharedMissingItem } from '@/lib/missingItems';
import { useLanguage } from '@/i18n/useLanguage';

interface MissingListProps {
  token: string;
  items: SharedMissingItem[];
  busyIds: ReadonlySet<string>;
  leavingIds: ReadonlySet<string>;
  onQuantityChange: (id: string, quantity: number) => void;
  onDelete: (id: string) => void;
  onShare: () => void;
  onPickFromCatalog: () => void;
  canManage: boolean;
}

export function MissingList({
  token,
  items,
  busyIds,
  leavingIds,
  onQuantityChange,
  onDelete,
  onShare,
  onPickFromCatalog,
  canManage,
}: MissingListProps) {
  const { t } = useLanguage();

  return (
    <section className="glass-card flex min-h-0 flex-1 flex-col overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line/60 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight text-ink">{t.listTitle}</h2>
            <p className="text-sm text-muted">{t.listSubtitle}</p>
          </div>
        </div>
        <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
          {canManage && (
            <button
              type="button"
              onClick={onPickFromCatalog}
              aria-label={t.productPickerButton}
              title={t.productPickerButton}
              className="btn-icon h-9 w-9 border border-line/60 bg-surface/60"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {items.length > 0 && (
            <>
              <span
                key={items.length}
                className="animate-pop rounded-full bg-accent/15 px-3 py-1 text-sm font-semibold text-accent"
              >
                {t.itemCount(items.length)}
              </span>
              <button type="button" onClick={onShare} className="btn-secondary max-w-full px-3 py-1.5">
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {t.shareButton}
              </button>
            </>
          )}
        </div>
      </header>

      {items.length === 0 ? (
        <div className="animate-fade-in flex flex-col items-center px-6 py-12 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent">
            <PackageOpen className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-ink">{t.emptyTitle}</h3>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{t.emptyText}</p>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain">
          {items.map((item) => (
            <MissingListRow
              key={item.id}
              token={token}
              item={item}
              busy={busyIds.has(item.id)}
              leaving={leavingIds.has(item.id)}
              onQuantityChange={onQuantityChange}
              onDelete={onDelete}
              canManage={canManage}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface MissingListRowProps {
  token: string;
  item: SharedMissingItem;
  busy: boolean;
  leaving: boolean;
  onQuantityChange: (id: string, quantity: number) => void;
  onDelete: (id: string) => void;
  canManage: boolean;
}

function MissingListRow({ token, item, busy, leaving, onQuantityChange, onDelete, canManage }: MissingListRowProps) {
  const { t } = useLanguage();
  const unitLabel = t.units[item.unit];

  return (
    <li
      className={`animate-row-in flex flex-wrap items-center gap-2 border-b border-line/40 px-3 py-2 transition-all duration-700 ease-out last:border-b-0 hover:bg-ink/5 sm:px-6 ${
        leaving ? '-translate-x-6 scale-95 opacity-0' : 'translate-x-0 scale-100 opacity-100'
      }`}
    >
      <ProductThumb token={token} photoId={item.photo_id} alt={item.name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-medium text-ink">{item.name}</p>
        <span className="mt-1 inline-block rounded-lg bg-ink/10 px-2 py-0.5 text-xs font-medium text-muted">
          {unitLabel}
        </span>
        <ItemStamp actor={item.last_actor} action={item.last_action} at={item.last_action_at} />
      </div>

      {canManage ? (
        <div
          className={`ml-auto flex shrink-0 items-center gap-1 rounded-full border border-line/60 bg-surface/60 p-1 transition-opacity duration-300 ${
            busy ? 'opacity-70' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => onQuantityChange(item.id, item.quantity - 1)}
            disabled={item.quantity <= 1 || busy}
            aria-label={t.decrease}
            className="btn-icon h-8 w-8"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span
            key={item.quantity}
            className="animate-pop min-w-[2.25rem] text-center text-base font-semibold tabular-nums text-ink"
            aria-live="polite"
          >
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => onQuantityChange(item.id, item.quantity + 1)}
            disabled={busy}
            aria-label={t.increase}
            className="btn-icon h-8 w-8"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <span className="min-w-[2.25rem] text-center text-base font-semibold tabular-nums text-ink">{item.quantity}</span>
      )}

      {canManage && (
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          disabled={busy}
          aria-label={t.deleteItem}
          title={t.deleteItem}
          className="btn-icon hover:bg-danger-bg/60 hover:text-danger"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </li>
  );
}
