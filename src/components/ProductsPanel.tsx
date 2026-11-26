import { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ProductForm } from '@/components/ProductForm';
import { ProductThumb } from '@/components/ProductThumb';
import { useProducts } from '@/hooks/useProducts';
import { useLanguage } from '@/i18n/useLanguage';
import type { Product } from '@/lib/products';

type PanelView = { kind: 'list' } | { kind: 'form'; product: Product | null };

interface ProductsPanelProps {
  token: string;
  canManage: boolean;
  onBack: () => void;
}

export function ProductsPanel({ token, canManage, onBack }: ProductsPanelProps) {
  const { t } = useLanguage();
  const { items, status, reload, save, remove } = useProducts(token);
  const [view, setView] = useState<PanelView>({ kind: 'list' });
  const [query, setQuery] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (product) =>
        product.name.toLowerCase().includes(needle) ||
        (product.barcode !== null && product.barcode.toLowerCase().includes(needle)),
    );
  }, [items, query]);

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
    const editing = view.product;
    return (
      <div className="animate-fade-in space-y-5">
        <h3 className="text-base font-semibold text-ink">{editing ? t.productEditTitle : t.productNewTitle}</h3>
        <ProductForm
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
            onClick={() => setView({ kind: 'form', product: null })}
            disabled={status !== 'ready'}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t.productNew}
          </button>
        )}
      </div>

      {!canManage && <p className="text-xs leading-relaxed text-muted">{t.productReadOnlyHint}</p>}

      {deleteFailed && (
        <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.productDeleteError}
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
            <Package className="h-7 w-7" aria-hidden="true" />
          </div>
          <h4 className="text-base font-semibold text-ink">{t.productEmptyTitle}</h4>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{t.productEmptyText}</p>
        </div>
      )}

      {status === 'ready' && items.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.productPickerSearch}
            className="field pl-10"
          />
        </div>
      )}

      {status === 'ready' && items.length > 0 && filtered.length === 0 && (
        <p className="px-1 py-6 text-center text-sm text-muted">{t.productPickerNoMatch}</p>
      )}

      {status === 'ready' && filtered.length > 0 && (
        <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/60">
          {filtered.map((product) => (
            <li key={product.id} className="animate-row-in px-4 py-4 transition-colors duration-500 hover:bg-ink/5">
              {confirmId === product.id ? (
                <div className="animate-fade-in flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium text-ink">{t.productDeleteConfirm}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      disabled={deletingId === product.id}
                      className="btn-secondary"
                    >
                      {t.supplierCancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(product.id)}
                      disabled={deletingId === product.id}
                      className="btn-secondary border-danger/40 text-danger hover:bg-danger-bg/60"
                    >
                      {deletingId === product.id && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      {t.supplierDeleteYes}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <ProductThumb token={token} photoId={product.photo_id} alt={product.name} size="h-12 w-12" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-ink">{product.name}</p>
                    <p className="mt-1 text-sm text-muted">
                      {product.quantity} {t.units[product.unit]}
                      {product.barcode && <span className="ml-2 tabular-nums">· {product.barcode}</span>}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setView({ kind: 'form', product })}
                        aria-label={t.productEditAction}
                        title={t.productEditAction}
                        className="btn-icon h-8 w-8"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteFailed(false);
                          setConfirmId(product.id);
                        }}
                        aria-label={t.productDeleteAction}
                        title={t.productDeleteAction}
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
