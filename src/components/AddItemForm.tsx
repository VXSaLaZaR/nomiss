import { useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, PackagePlus, Search } from 'lucide-react';
import { PhotoPicker } from '@/components/PhotoPicker';
import { UnitSelector } from '@/components/UnitSelector';
import { VoiceInputButton } from '@/components/VoiceInputButton';
import type { NewMissingItem, Unit } from '@/lib/missingItems';
import { applySpokenItem, type SpokenItem } from '@/lib/voiceInput';
import { useAlert } from '@/i18n/useAlert';

interface AddItemFormProps {
  title: string;
  subtitle: string;
  onAdd: (input: NewMissingItem) => Promise<void>;
  onPickFromCatalog?: () => void;
}

export function AddItemForm({ title, subtitle, onAdd, onPickFromCatalog }: AddItemFormProps) {
  const { t, error, setError } = useAlert();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState<Unit>('piece');
  const [photo, setPhoto] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSpoken = (parsed: SpokenItem) => {
    const applied = applySpokenItem(parsed, { name: setName, quantity: setQuantity, unit: setUnit });
    setError(applied ? null : 'voiceNotUnderstood');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    const parsedQuantity = Number(quantity);

    if (!trimmedName) {
      setError('nameRequired');
      return;
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setError('quantityInvalid');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onAdd({ name: trimmedName, quantity: parsedQuantity, unit, photo });
      setName('');
      setQuantity('1');
      setUnit('piece');
      setPhoto(null);
    } catch {
      setError('saveError');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="glass-card p-3 sm:p-6">
      <div className="mb-3 flex items-start gap-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          <PackagePlus className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold leading-tight text-ink sm:text-lg">{title}</h2>
          <p className="page-subtitle mt-0.5 truncate text-xs text-muted">{subtitle}</p>
        </div>
        {onPickFromCatalog && (
          <button
            type="button"
            onClick={onPickFromCatalog}
            aria-label={t.productPickerButton}
            title={t.productPickerButton}
            className="btn-icon h-10 w-10 border border-line/60 bg-surface/60"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3 sm:space-y-4">
        <div>
          <label htmlFor="product-name" className="field-label">
            {t.productName}
          </label>
          <div className="flex items-center gap-3">
            <input
              id="product-name"
              type="text"
              value={name}
              maxLength={200}
              placeholder={t.productNamePlaceholder}
              onChange={(event) => setName(event.target.value)}
              className="field min-w-0 flex-1"
            />
            <VoiceInputButton onFields={handleSpoken} onListeningChange={setListening} onAlert={setError} />
          </div>
          {listening && (
            <p className="animate-fade-in mt-2 text-xs text-accent">{t.voiceListening}</p>
          )}
          {!listening && error === t.voiceNotHeard && (
            <p role="status" className="animate-fade-in mt-2 text-xs text-danger">{error}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="product-quantity" className="field-label">
              {t.quantity}
            </label>
            <input
              id="product-quantity"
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
        </div>

        <div>
          <span className="field-label">{t.photoPreview}</span>
          <PhotoPicker photo={photo} onChange={setPhoto} onError={setError} />
        </div>

        {error && (
          <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full max-w-full">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {submitting ? t.adding : t.addButton}
        </button>
      </form>
    </section>
  );
}
