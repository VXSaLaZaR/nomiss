import { useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Pencil, Plus, Trash2, Warehouse } from 'lucide-react';
import { ProductThumb } from '@/components/ProductThumb';
import { StockItemForm } from '@/components/StockItemForm';
import { useStockItems } from '@/hooks/useStockItems';
import { useLanguage } from '@/i18n/useLanguage';
import type { ActivityRecorder } from '@/lib/activity';
import type { StockItem } from '@/lib/stockItems';

type PanelView = { kind: 'list' } | { kind: 'form'; item: StockItem | null };

interface StockItemsPanelProps {
  token: string;
  canManage: boolean;
  onBack: () => void;
  onActivity: ActivityRecorder;
}

export function StockItemsPanel({ token, canManage, onBack, onActivity }: StockItemsPanelProps) {
  const { t } = useLanguage();
  const { items, status, reload, save, remove } = useStockItems(token, onActivity);
  const [view, setView] = useState<PanelView>({ kind: 'list' });
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const handleDelete = async (id: string) => {
    setDeleteFailed(false);
    setDeletingId(id);
    try {
      await remove(id);
      setConfirmId(null);
    } catch {
      setDeleteFailed(true);
    } finally {
      setDeletingId(null);
    }
  };

  if (view.kind === 'form') {
    const editing = view.item;
    return (
      <div className="animate-fade-in space-y-5">
        <h3 className="text-base font-semibold text-ink">{editing ? t.stockEditTitle : t.stockNewTitle}</h3>
        <StockItemForm
          token={token}
          initial={editing}
          onSave={async (input) => {
            await save(editing?.id ?? null, input);
            setView({ kind: 'list' });
          }}
          onCancel={() => setView({ kind: 'list' })}
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.backAction}
        </button>
        {canManage && (
          <button
            type="button"
            onClick={() => setView({ kind: 'form', item: null })}
            disabled={status !== 'ready'}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t.stockNew}
          </button>
        )}
      </div>

      {!canManage && <p className="text-xs leading-relaxed text-muted">{t.stockReadOnlyHint}</p>}

      {deleteFailed && (
        <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.stockDeleteError}
        </p>
      )}

      {status === 'loading' && (
        <div className="flex items-center justify-center gap-3 py-10 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t.loading}
        </div>
      )}

      {status === 'error' && (
        <div role="alert" className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-danger">{t.loadError}</p>
          <button type="button" onClick={() => void reload()} className="btn-secondary">
            {t.retry}
          </button>
        </div>
      )}

      {status === 'ready' && items.length === 0 && (
        <div className="animate-fade-in flex flex-col items-center px-4 py-10 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent">
            <Warehouse className="h-7 w-7" aria-hidden="true" />
          </div>
          <h4 className="text-base font-semibold text-ink">{t.stockEmptyTitle}</h4>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{t.stockEmptyText}</p>
        </div>
      )}

      {status === 'ready' && items.length > 0 && (
        <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/60">
          {items.map((item) => (
            <li key={item.id} className="animate-row-in px-4 py-4 transition-colors duration-500 hover:bg-ink/5">
              {confirmId === item.id ? (
                <div className="animate-fade-in flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium text-ink">{t.stockDeleteConfirm}</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setConfirmId(null)} disabled={deletingId === item.id} className="btn-secondary">
                      {t.stockCancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      disabled={deletingId === item.id}
                      className="btn-secondary border-danger/40 text-danger hover:bg-danger-bg/60"
                    >
                      {deletingId === item.id && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      {t.stockDeleteYes}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <ProductThumb token={token} photoId={item.photo_id} alt={item.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-ink">{item.name}</p>
                    <p className="mt-1 text-sm text-muted">
                      {item.quantity} {t.units[item.unit]}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setView({ kind: 'form', item })}
                        aria-label={t.stockEditAction}
                        title={t.stockEditAction}
                        className="btn-icon h-8 w-8"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteFailed(false);
                          setConfirmId(item.id);
                        }}
                        aria-label={t.stockDeleteAction}
                        title={t.stockDeleteAction}
                        className="btn-icon h-8 w-8 hover:bg-danger-bg/60 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
