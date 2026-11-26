import { useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Mail, Pencil, Phone, Plus, Trash2, Truck } from 'lucide-react';
import { SupplierForm } from '@/components/SupplierForm';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useLanguage } from '@/i18n/useLanguage';
import type { ActivityRecorder } from '@/lib/activity';
import type { Supplier } from '@/lib/suppliers';

type PanelView = { kind: 'list' } | { kind: 'form'; supplier: Supplier | null };

interface SuppliersPanelProps {
  token: string;
  canManage: boolean;
  onBack: () => void;
  onActivity: ActivityRecorder;
}

export function SuppliersPanel({ token, canManage, onBack, onActivity }: SuppliersPanelProps) {
  const { t } = useLanguage();
  const { items, status, reload, save, remove } = useSuppliers(token, onActivity);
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
    const editing = view.supplier;
    return (
      <div className="animate-fade-in space-y-5">
        <h3 className="text-base font-semibold text-ink">
          {editing ? t.supplierEditTitle : t.supplierNewTitle}
        </h3>
        <SupplierForm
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
            onClick={() => setView({ kind: 'form', supplier: null })}
            disabled={status !== 'ready'}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t.supplierNew}
          </button>
        )}
      </div>

      {!canManage && <p className="text-xs leading-relaxed text-muted">{t.supplierReadOnlyHint}</p>}

      {deleteFailed && (
        <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.supplierDeleteError}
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
            <Truck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h4 className="text-base font-semibold text-ink">{t.supplierEmptyTitle}</h4>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{t.supplierEmptyText}</p>
        </div>
      )}

      {status === 'ready' && items.length > 0 && (
        <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/60">
          {items.map((supplier) => (
            <li key={supplier.id} className="animate-row-in px-4 py-4 transition-colors duration-500 hover:bg-ink/5">
              {confirmId === supplier.id ? (
                <div className="animate-fade-in flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium text-ink">{t.supplierDeleteConfirm}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      disabled={deletingId === supplier.id}
                      className="btn-secondary"
                    >
                      {t.supplierCancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(supplier.id)}
                      disabled={deletingId === supplier.id}
                      className="btn-secondary border-danger/40 text-danger hover:bg-danger-bg/60"
                    >
                      {deletingId === supplier.id && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      {t.supplierDeleteYes}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-ink">{supplier.name}</p>
                    {(supplier.phone || supplier.email) && (
                      <div className="mt-1 flex flex-col gap-1 text-sm text-muted">
                        {supplier.phone && (
                          <span className="flex items-center gap-2">
                            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{supplier.phone}</span>
                          </span>
                        )}
                        {supplier.email && (
                          <span className="flex items-center gap-2">
                            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{supplier.email}</span>
                          </span>
                        )}
                      </div>
                    )}
                    {supplier.notes && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{supplier.notes}</p>}
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setView({ kind: 'form', supplier })}
                        aria-label={t.supplierEditAction}
                        title={t.supplierEditAction}
                        className="btn-icon h-8 w-8"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteFailed(false);
                          setConfirmId(supplier.id);
                        }}
                        aria-label={t.supplierDeleteAction}
                        title={t.supplierDeleteAction}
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
