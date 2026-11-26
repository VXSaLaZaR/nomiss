import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Receipt, Trash2, Upload } from 'lucide-react';
import { languageLocale } from '@/i18n/languages';
import type { Language } from '@/i18n/translations';
import { useLanguage } from '@/i18n/useLanguage';
import type { AlertKey } from '@/i18n/useAlert';
import { readMoney } from '@/lib/invoiceParse';
import { formatDateTime } from '@/lib/formatTime';
import { fetchProducts } from '@/lib/products';
import {
  compareWithHistory,
  deletePurchase,
  fetchPurchases,
  normalizePurchaseName,
  priceSeries,
  purchaseNames,
  savePurchase,
  type ComparedLine,
  type PricePoint,
  type PurchaseRecord,
} from '@/lib/purchases';

interface PurchasesPanelProps {
  token: string;
  canManage: boolean;
  onBack: () => void;
}

interface Draft {
  fileName: string;
  lines: ComparedLine[];
  priceTexts: string[];
  quantityTexts: string[];
}

function priceInputValue(value: number): string {
  if (value <= 0) return '';
  return value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function quantityInputValue(value: number): string {
  if (value <= 0) return '';
  return String(value).replace('.', ',');
}

function draftSource(lines: ComparedLine[], index: number, patch: Partial<ComparedLine>): ComparedLine[] {
  return lines.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line));
}

function money(value: number, language: Language): string {
  return new Intl.NumberFormat(languageLocale(language), { style: 'currency', currency: 'TRY' }).format(value);
}

function percentLabel(value: number, language: Language): string {
  return new Intl.NumberFormat(languageLocale(language), {
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(value);
}

function PriceChart({ points, language }: { points: PricePoint[]; language: Language }) {
  const width = 320;
  const height = 112;
  const pad = 16;
  const prices = points.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min || 1;
  const coords = points.map((point, index) => {
    const x = pad + (index * (width - pad * 2)) / (points.length - 1);
    const y = height - pad - ((point.price - min) / span) * (height - pad * 2);
    return { ...point, x, y, index };
  });

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-28 w-full text-accent" role="img">
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={coords.map((point) => `${point.x},${point.y}`).join(' ')}
        />
        {coords.map((point) => (
          <circle key={`${point.at}-${point.index}`} cx={point.x} cy={point.y} r="3.5" fill="currentColor" />
        ))}
      </svg>
      <ul className="space-y-1">
        {points.map((point, index) => (
          <li key={`${point.at}-${index}`} className="flex items-center justify-between gap-3 text-xs">
            <span className="text-muted">{formatDateTime(point.at, language)}</span>
            <span className="font-medium text-ink">{money(point.price, language)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChangeCell({ line, language, firstLabel }: { line: ComparedLine; language: Language; firstLabel: string }) {
  if (line.changePercent == null) return <span className="text-xs text-muted">{firstLabel}</span>;
  const up = line.changePercent > 0;
  return (
    <span className={`text-xs font-semibold ${up ? 'text-danger' : 'text-success'}`}>
      %{percentLabel(line.changePercent, language)}
    </span>
  );
}

export function PurchasesPanel({ token, canManage, onBack }: PurchasesPanelProps) {
  const { t, language } = useLanguage();
  const fileRef = useRef<HTMLInputElement>(null);
  const [records, setRecords] = useState<PurchaseRecord[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [messageKey, setMessageKey] = useState<AlertKey | null>(null);
  const message = messageKey ? t[messageKey] : null;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selected, setSelected] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    setStatus('loading');
    setMessageKey(null);
    try {
      const next = await fetchPurchases(token);
      setRecords(next);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  };

  useEffect(() => {
    void load();
    // The list is loaded once for this panel session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const names = useMemo(() => purchaseNames(records), [records]);
  const activeName = names.includes(selected) ? selected : (names[0] ?? '');
  const series = useMemo(() => (activeName ? priceSeries(records, activeName) : []), [records, activeName]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setMessageKey(null);
    setScanning(true);
    try {
      const { extractInvoiceLines } = await import('@/lib/invoiceOcr');
      const parsed = await extractInvoiceLines(file);
      let catalog: Awaited<ReturnType<typeof fetchProducts>> = [];
      try {
        catalog = await fetchProducts(token);
      } catch {
        catalog = [];
      }
      const catalogNames = new Map(catalog.map((product) => [normalizePurchaseName(product.name), product.name]));
      const lines =
        parsed.length > 0
          ? parsed.map((line) => ({
              name: catalogNames.get(normalizePurchaseName(line.name)) ?? line.name,
              quantity: line.quantity,
              unit_price: line.unitPrice,
            }))
          : [{ name: '', quantity: 1, unit_price: 0 }];
      setDraft({
        fileName: file.name,
        lines: compareWithHistory(lines, records),
        priceTexts: lines.map((line) => priceInputValue(line.unit_price)),
        quantityTexts: lines.map((line) => quantityInputValue(line.quantity)),
      });
    } catch (error) {
      setMessageKey(error instanceof Error && error.message === 'too_large' ? 'purchasesTooLarge' : 'purchasesReadError');
    } finally {
      setScanning(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const updateDraft = (index: number, patch: Partial<ComparedLine>, texts?: { priceText?: string; quantityText?: string }) => {
    setDraft((current) => {
      if (!current) return current;
      const source = draftSource(current.lines, index, patch).map((line) => ({
        name: line.name,
        quantity: line.quantity,
        unit_price: line.unit_price,
      }));
      return {
        ...current,
        lines: compareWithHistory(source, records),
        priceTexts:
          texts?.priceText === undefined ? current.priceTexts : current.priceTexts.map((text, textIndex) => (textIndex === index ? texts.priceText ?? '' : text)),
        quantityTexts:
          texts?.quantityText === undefined
            ? current.quantityTexts
            : current.quantityTexts.map((text, textIndex) => (textIndex === index ? texts.quantityText ?? '' : text)),
      };
    });
  };

  const handleSave = async () => {
    if (!draft) return;
    const lines = draft.lines
      .map((line) => ({ name: line.name.trim(), quantity: line.quantity, unit_price: line.unit_price }))
      .filter((line) => line.name || line.unit_price > 0);
    if (lines.length === 0 || lines.some((line) => !line.name || line.unit_price <= 0 || line.quantity <= 0)) {
      setMessageKey('purchasesPriceRequired');
      return;
    }
    setSaving(true);
    setMessageKey(null);
    try {
      const saved = await savePurchase(token, draft.fileName, lines);
      setRecords((current) => [saved, ...current]);
      setSelected(draft.lines[0]?.name ?? '');
      setDraft(null);
    } catch {
      setMessageKey('saveError');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setMessageKey(null);
    try {
      await deletePurchase(token, id);
      setRecords((current) => current.filter((record) => record.id !== id));
      setConfirmId(null);
    } catch {
      setMessageKey('saveError');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.backAction}
        </button>
        {canManage && (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={status !== 'ready' || scanning || saving}
              className="btn-primary"
            >
              {scanning ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
              {scanning ? t.purchasesScanning : t.purchasesUpload}
            </button>
          </>
        )}
      </div>

      {!canManage && <p className="text-xs leading-relaxed text-muted">{t.purchasesReadOnlyHint}</p>}

      {message && (
        <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {message}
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
          <button type="button" onClick={() => void load()} className="btn-secondary">
            {t.retry}
          </button>
        </div>
      )}

      {status === 'ready' && draft && (
        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-ink">{t.purchasesCompareTitle}</h4>
          <p className="text-xs text-muted">{draft.fileName}</p>
          <div className="space-y-2">
            {draft.lines.map((line, index) => (
              <div key={index} className="space-y-2 rounded-2xl border border-line/60 px-3 py-2">
                <label className="block">
                  <span className="field-label">{t.purchasesName}</span>
                  <input className="field" value={line.name} onChange={(event) => updateDraft(index, { name: event.target.value })} />
                </label>
                <label className="block">
                  <span className="field-label">{t.purchasesQuantity}</span>
                  <input
                    className="field"
                    inputMode="decimal"
                    value={draft.quantityTexts[index] ?? ''}
                    onChange={(event) => {
                      const raw = event.target.value;
                      const quantity = readMoney(raw);
                      updateDraft(index, { quantity: quantity && quantity > 0 ? quantity : 0 }, { quantityText: raw });
                    }}
                  />
                </label>
                <label className="block">
                  <span className="field-label">{t.purchasesPrice}</span>
                  <input
                    className="field"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={draft.priceTexts[index] ?? ''}
                    onChange={(event) => {
                      const raw = event.target.value;
                      const price = readMoney(raw);
                      updateDraft(index, { unit_price: price ?? 0 }, { priceText: raw });
                    }}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                  {line.previousPrice != null && (
                    <span>
                      {t.purchasesPrevious}: {money(line.previousPrice, language)}
                    </span>
                  )}
                  <ChangeCell line={line} language={language} firstLabel={t.purchasesFirst} />
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              setDraft((current) =>
                current
                  ? {
                      ...current,
                      lines: compareWithHistory(
                        [...current.lines.map((line) => ({ name: line.name, quantity: line.quantity, unit_price: line.unit_price })), { name: '', quantity: 1, unit_price: 0 }],
                        records,
                      ),
                      priceTexts: [...current.priceTexts, ''],
                      quantityTexts: [...current.quantityTexts, '1'],
                    }
                  : current,
              )
            }
          >
            {t.purchasesAddLine}
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={() => void handleSave()} disabled={saving} className="btn-primary">
              {saving ? t.purchasesSaving : t.purchasesSave}
            </button>
            <button type="button" onClick={() => setDraft(null)} disabled={saving} className="btn-secondary">
              {t.purchasesCancel}
            </button>
          </div>
        </section>
      )}

      {status === 'ready' && names.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-ink">{t.purchasesChartTitle}</h4>
          <label className="block space-y-1.5">
            <span className="field-label">{t.purchasesChartPick}</span>
            <select className="field" value={activeName} onChange={(event) => setSelected(event.target.value)}>
              {names.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {series.length >= 2 ? (
            <div className="rounded-2xl border border-line/60 px-3 py-3">
              <PriceChart points={series} language={language} />
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-muted">{t.purchasesChartEmpty}</p>
          )}
        </section>
      )}

      {status === 'ready' && records.length === 0 && !draft && (
        <div className="animate-fade-in flex flex-col items-center px-4 py-10 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent">
            <Receipt className="h-7 w-7" aria-hidden="true" />
          </div>
          <h4 className="text-base font-semibold text-ink">{t.purchasesEmptyTitle}</h4>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{t.purchasesEmptyText}</p>
        </div>
      )}

      {status === 'ready' && records.length > 0 && (
        <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/60">
          {records.map((record) => {
            const lines = compareWithHistory(record.lines, records, record.created_at);
            return (
              <li key={record.id} className="animate-row-in space-y-3 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{record.file_name}</p>
                    <p className="mt-0.5 text-xs text-muted">{formatDateTime(record.created_at, language)}</p>
                  </div>
                  {canManage &&
                    (confirmId === record.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(record.id)}
                        disabled={deletingId === record.id}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        {t.purchasesDeleteYes}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(record.id)}
                        aria-label={t.purchasesDeleteAction}
                        className="btn-icon"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ))}
                </div>
                {confirmId === record.id && <p className="text-sm text-ink">{t.purchasesDeleteConfirm}</p>}
                <LineTable lines={lines} language={language} t={t} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function LineTable({
  lines,
  language,
  t,
}: {
  lines: ComparedLine[];
  language: Language;
  t: ReturnType<typeof useLanguage>['t'];
}) {
  return (
    <div className="space-y-2">
      {lines.map((line, index) => (
        <div key={`${line.name}-${index}`} className="rounded-2xl border border-line/60 px-3 py-2">
          <p className="text-sm font-medium text-ink">{line.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span>
              {t.purchasesQuantity}: {line.quantity}
            </span>
            <span>
              {t.purchasesPrice}: {money(line.unit_price, language)}
            </span>
            {line.previousPrice != null && (
              <span>
                {t.purchasesPrevious}: {money(line.previousPrice, language)}
              </span>
            )}
            <ChangeCell line={line} language={language} firstLabel={t.purchasesFirst} />
          </div>
        </div>
      ))}
    </div>
  );
}
