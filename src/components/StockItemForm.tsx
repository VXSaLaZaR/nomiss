import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { PhotoPicker } from '@/components/PhotoPicker';
import { UnitSelector } from '@/components/UnitSelector';
import { VoiceInputButton } from '@/components/VoiceInputButton';
import { useAlert } from '@/i18n/useAlert';
import { fetchProductPhoto, type Unit } from '@/lib/missingItems';
import type { StockItem, StockItemInput } from '@/lib/stockItems';
import { applySpokenItem, type SpokenItem } from '@/lib/voiceInput';

interface StockItemFormProps {
  token: string;
  initial: StockItem | null;
  onSave: (input: StockItemInput) => Promise<void>;
  onCancel: () => void;
}

export function StockItemForm({ token, initial, onSave, onCancel }: StockItemFormProps) {
  const { t, error, setError } = useAlert();
  const [name, setName] = useState(initial?.name ?? '');
  const [quantity, setQuantity] = useState(initial ? String(initial.quantity) : '1');
  const [unit, setUnit] = useState<Unit>(initial?.unit ?? 'piece');
  const [photo, setPhoto] = useState<string | null>(null);
  const photoTouchedRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [listening, setListening] = useState(false);

  const handleSpoken = (parsed: SpokenItem) => {
    const applied = applySpokenItem(parsed, { name: setName, quantity: setQuantity, unit: setUnit });
    setError(applied ? null : 'voiceNotUnderstood');
  };

  useEffect(() => {
    if (!initial?.photo_id) return;
    let cancelled = false;
    fetchProductPhoto(token, initial.photo_id)
      .then((data) => {
        if (!cancelled && !photoTouchedRef.current) setPhoto(data);
      })
      .catch(() => {
        if (!cancelled) setError('photoError');
      });
    return () => {
      cancelled = true;
    };
  }, [token, initial?.photo_id, setError]);

  const handlePhotoChange = (next: string | null) => {
    photoTouchedRef.current = true;
    setPhoto(next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const amount = Number(quantity);
    if (!name.trim()) {
      setError('stockNameRequired');
      return;
    }
    if (!Number.isInteger(amount) || amount < 1) {
      setError('stockQuantityInvalid');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: name.trim(),
        quantity: amount,
        unit,
        photo: photoTouchedRef.current ? (photo ?? '') : null,
      });
    } catch {
      setError('saveError');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="animate-fade-in space-y-4">
      <div>
        <label htmlFor="stock-item-name" className="field-label">
          {t.stockName}
        </label>
        <div className="flex items-center gap-3">
          <input
            id="stock-item-name"
            type="text"
            value={name}
            maxLength={200}
            onChange={(event) => setName(event.target.value)}
            className="field min-w-0 flex-1"
          />
          <VoiceInputButton onFields={handleSpoken} onListeningChange={setListening} onAlert={setError} />
        </div>
        {listening && <p className="animate-fade-in mt-2 text-xs text-accent">{t.voiceListening}</p>}
        {!listening && error === t.voiceNotHeard && (
          <p role="status" className="animate-fade-in mt-2 text-xs text-danger">{error}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[8rem_1fr]">
        <div>
          <label htmlFor="stock-item-quantity" className="field-label">
            {t.stockQuantity}
          </label>
          <input
            id="stock-item-quantity"
            type="number"
            min={1}
            max={100000}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            className="field"
          />
        </div>
        <div>
          <span className="field-label">{t.stockUnit}</span>
          <UnitSelector value={unit} onChange={setUnit} />
        </div>
      </div>

      <div>
        <span className="field-label">{t.photoPreview}</span>
        <PhotoPicker photo={photo} onChange={handlePhotoChange} onError={setError} />
      </div>

      {error && (
        <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} disabled={saving} className="btn-secondary flex-1">
          {t.stockCancel}
        </button>
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {saving ? t.stockSaving : t.stockSave}
        </button>
      </div>
    </form>
  );
}
