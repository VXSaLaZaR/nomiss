import { useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Mail, Pencil, Phone, Plus, Tag, Trash2, UserRound } from 'lucide-react';
import { BrandForm } from '@/components/StockForm';
import { useStocks } from '@/hooks/useStocks';
import { useLanguage } from '@/i18n/useLanguage';
import type { ActivityRecorder } from '@/lib/activity';
import type { StockBrand } from '@/lib/stocks';

type PanelView = { kind: 'list' } | { kind: 'form'; brand: StockBrand | null };

interface StocksPanelProps {
  token: string;
  canManage: boolean;
  onBack: () => void;
  onActivity: ActivityRecorder;
}

export function BrandsPanel({ token, canManage, onBack, onActivity }: StocksPanelProps) {
  const { t } = useLanguage();
  const { items, status, reload, save, remove } = useStocks(token, onActivity);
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
    const editing = view.brand;
    return (
      <div className="animate-fade-in space-y-5">
        <h3 className="text-base font-semibold text-ink">{editing ? t.brandEditTitle : t.brandNewTitle}</h3>
        <BrandForm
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
            onClick={() => setView({ kind: 'form', brand: null })}
            disabled={status !== 'ready'}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t.brandNew}
          </button>
        )}
      </div>

      {!canManage && <p className="text-xs leading-relaxed text-muted">{t.brandReadOnlyHint}</p>}

      {deleteFailed && (
        <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.brandDeleteError}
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
            <Tag className="h-7 w-7" aria-hidden="true" />
          </div>
          <h4 className="text-base font-semibold text-ink">{t.brandEmptyTitle}</h4>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{t.brandEmptyText}</p>
        </div>
      )}

      {status === 'ready' && items.length > 0 && (
        <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/60">
          {items.map((brand) => (
            <li key={brand.id} className="animate-row-in px-4 py-4 transition-colors duration-500 hover:bg-ink/5">
              {confirmId === brand.id ? (
                <div className="animate-fade-in flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium text-ink">{t.brandDeleteConfirm}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      disabled={deletingId === brand.id}
                      className="btn-secondary"
                    >
                      {t.brandCancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(brand.id)}
                      disabled={deletingId === brand.id}
                      className="btn-secondary border-danger/40 text-danger hover:bg-danger-bg/60"
                    >
                      {deletingId === brand.id && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      {t.brandDeleteYes}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-ink">{brand.name}</p>
                    {(brand.contact_name || brand.phone || brand.email) && (
                      <div className="mt-1 flex flex-col gap-1 text-sm text-muted">
                        {brand.contact_name && (
                          <span className="flex items-center gap-2">
                            <UserRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{brand.contact_name}</span>
                          </span>
                        )}
                        {brand.phone && (
                          <span className="flex items-center gap-2">
                            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{brand.phone}</span>
                          </span>
                        )}
                        {brand.email && (
                          <span className="flex items-center gap-2">
                            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{brand.email}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setView({ kind: 'form', brand })}
                        aria-label={t.brandEditAction}
                        title={t.brandEditAction}
                        className="btn-icon h-8 w-8"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteFailed(false);
                          setConfirmId(brand.id);
                        }}
                        aria-label={t.brandDeleteAction}
                        title={t.brandDeleteAction}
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
