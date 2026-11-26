import { useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Package, Search } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { ProductThumb } from '@/components/ProductThumb';
import { UnitSelector } from '@/components/UnitSelector';
import { useProducts } from '@/hooks/useProducts';
import { useAlert } from '@/i18n/useAlert';
import { useLanguage } from '@/i18n/useLanguage';
import { fetchProductPhoto, type NewMissingItem, type Unit } from '@/lib/missingItems';
import type { Product } from '@/lib/products';

interface ProductPickerProps {
  token: string;
  onPick: (input: NewMissingItem) => Promise<void>;
  onClose: () => void;
}

export function ProductPicker({ token, onPick, onClose }: ProductPickerProps) {
  const { t } = useLanguage();
  const { items, status, reload } = useProducts(token);
  const [selected, setSelected] = useState<Product | null>(null);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (product) =>
        product.name.toLowerCase().includes(needle) ||
        (product.barcode !== null && product.barcode.toLowerCase().includes(needle)),
    );
  }, [items, query]);

  return (
    <Modal title={selected ? t.productPickerChoose : t.productPickerTitle} onClose={onClose}>
      {selected ? (
        <PickForm
          token={token}
          product={selected}
          onBack={() => setSelected(null)}
          onPick={onPick}
          onDone={onClose}
        />
      ) : (
        <div className="animate-fade-in space-y-3">
          {status === 'loading' && (
            <div className="flex items-center justify-center gap-3 py-8 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t.loading}
            </div>
          )}

          {status === 'error' && (
            <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-danger">{t.loadError}</p>
              <button type="button" onClick={() => void reload()} className="btn-secondary">
                {t.retry}
              </button>
            </div>
          )}

          {status === 'ready' && items.length === 0 && (
            <div className="flex flex-col items-center px-2 py-8 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent">
                <Package className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-muted">{t.productPickerEmpty}</p>
            </div>
          )}

          {status === 'ready' && items.length > 0 && (
            <>
              <label htmlFor="product-picker-search" className="sr-only">
                {t.productPickerSearch}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  id="product-picker-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t.productPickerSearch}
                  className="field pl-10"
                />
              </div>
              {filtered.length === 0 ? (
                <p className="px-1 py-6 text-center text-sm text-muted">{t.productPickerNoMatch}</p>
              ) : (
                <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/60">
                  {filtered.map((product) => (
                    <li key={product.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(product)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-500 hover:bg-ink/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                      >
                        <ProductThumb token={token} photoId={product.photo_id} alt={product.name} size="h-10 w-10" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{product.name}</span>
                          <span className="block text-xs text-muted">
                            {product.quantity} {t.units[product.unit]}
                            {product.barcode && <span className="ml-2 tabular-nums">· {product.barcode}</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

interface PickFormProps {
  token: string;
  product: Product;
  onBack: () => void;
  onPick: (input: NewMissingItem) => Promise<void>;
  onDone: () => void;
}

function PickForm({ token, product, onBack, onPick, onDone }: PickFormProps) {
  const { t, error, setError } = useAlert();
  const [quantity, setQuantity] = useState(String(product.quantity));
  const [unit, setUnit] = useState<Unit>(product.unit);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setError('quantityInvalid');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const photo = product.photo_id ? await fetchProductPhoto(token, product.photo_id) : null;
      await onPick({ name: product.name, quantity: parsedQuantity, unit, photo });
      onDone();
    } catch {
      setError('saveError');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="animate-fade-in space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-line/60 bg-ink/5 px-4 py-3">
        <ProductThumb token={token} photoId={product.photo_id} alt={product.name} size="h-10 w-10" />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{product.name}</p>
      </div>

      <div>
        <label htmlFor="picker-quantity" className="field-label">
          {t.quantity}
        </label>
        <input
          id="picker-quantity"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          className="field"
        />
      </div>

      <div>
        <span className="field-label">{t.unit}</span>
        <UnitSelector value={unit} onChange={setUnit} />
      </div>

      {error && (
        <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onBack} disabled={submitting} className="btn-secondary flex-1">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.back}
        </button>
        <button type="submit" disabled={submitting} className="btn-primary flex-1">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {submitting ? t.productPickerAdding : t.productPickerAdd}
        </button>
      </div>
    </form>
  );
}
