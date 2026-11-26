import { useState } from 'react';
import { Check } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { ProductThumb } from '@/components/ProductThumb';
import { useLanguage } from '@/i18n/useLanguage';
import type { OrderPackage } from '@/lib/orderPackages';

interface ReturnItemsDialogProps {
  token: string;
  order: OrderPackage;
  busy: boolean;
  onSubmit: (itemIds: string[]) => void;
  onClose: () => void;
}

export function ReturnItemsDialog({ token, order, busy, onSubmit, onClose }: ReturnItemsDialogProps) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Modal title={t.returnTitle} onClose={onClose}>
      <p className="text-sm leading-relaxed text-muted">{t.returnSubtitle}</p>

      <ul className="mt-5 space-y-2">
        {order.items.map((item) => {
          const checked = selected.has(item.id);
          const returned = item.returned_at !== null;
          return (
            <li key={item.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(item.id)}
                disabled={busy || returned}
                className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors duration-500 disabled:cursor-default ${
                  checked ? 'border-accent/60 bg-accent/10' : 'border-line/60 bg-ink/5 hover:border-line'
                } ${returned ? 'opacity-60' : ''}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-500 ${
                    checked ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-surface'
                  }`}
                  aria-hidden="true"
                >
                  {checked && <Check className="h-3.5 w-3.5 animate-pop" />}
                </span>
                {item.photo_id && (
                  <ProductThumb token={token} photoId={item.photo_id} alt={item.name} size="h-9 w-9" />
                )}
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{item.name}</span>
                {returned && (
                  <span className="shrink-0 rounded-full border border-warning/40 bg-warning/15 px-2 py-0.5 text-[11px] font-semibold text-warning">
                    {t.returnedBadge}
                  </span>
                )}
                <span className="text-sm tabular-nums text-muted">
                  {item.quantity} {t.units[item.unit]}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {selected.size === 0 && <p className="mt-4 text-center text-xs text-muted">{t.returnNothing}</p>}

      <button
        type="button"
        onClick={() => onSubmit([...selected])}
        disabled={busy || selected.size === 0}
        className="btn-primary mt-4 w-full"
      >
        {t.returnSubmit(selected.size)}
      </button>
    </Modal>
  );
}
