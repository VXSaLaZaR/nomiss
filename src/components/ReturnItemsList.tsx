import { PackageOpen, Share2, Trash2, Undo2 } from 'lucide-react';
import { ItemStamp } from '@/components/ItemStamp';
import { ProductThumb } from '@/components/ProductThumb';
import type { ReturnItem } from '@/lib/returnItems';
import { useLanguage } from '@/i18n/useLanguage';

interface ReturnItemsListProps {
  token: string;
  items: ReturnItem[];
  busyIds: ReadonlySet<string>;
  onDelete: (id: string) => void;
  onShare: () => void;
  canManage: boolean;
}

export function ReturnItemsList({ token, items, busyIds, onDelete, onShare, canManage }: ReturnItemsListProps) {
  const { t } = useLanguage();

  return (
    <section className="glass-card flex min-h-0 flex-1 flex-col overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line/60 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <Undo2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight text-ink">{t.returnListTitle}</h2>
            <p className="text-sm text-muted">{t.returnListSubtitle}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {items.length > 0 && (
            <>
              <span
                key={items.length}
                className="animate-pop shrink-0 rounded-full bg-accent/15 px-3 py-1 text-sm font-semibold text-accent"
              >
                {t.itemCount(items.length)}
              </span>
              <button type="button" onClick={onShare} className="btn-secondary px-3 py-1.5">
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
          <h3 className="text-base font-semibold text-ink">{t.returnEmptyTitle}</h3>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{t.returnEmptyText}</p>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain">
          {items.map((item) => {
            const busy = busyIds.has(item.id);
            return (
              <li
                key={item.id}
                className="animate-row-in flex items-center gap-2 border-b border-line/40 px-3 py-2 transition-colors duration-500 last:border-b-0 hover:bg-ink/5 sm:px-6"
              >
                <ProductThumb token={token} photoId={item.photo_id} alt={item.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-medium text-ink">{item.name}</p>
                  <span className="mt-1 inline-block rounded-lg bg-ink/10 px-2 py-0.5 text-xs font-medium text-muted">
                    {item.quantity} {t.units[item.unit]}
                  </span>
                  <ItemStamp actor={item.last_actor} action={item.last_action} at={item.last_action_at} />
                </div>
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
          })}
        </ul>
      )}
    </section>
  );
}
