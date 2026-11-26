import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { PhotoPicker } from '@/components/PhotoPicker';
import { UnitSelector } from '@/components/UnitSelector';
import { VoiceInputButton } from '@/components/VoiceInputButton';
import { fetchProductPhoto, type Unit } from '@/lib/missingItems';
import { isDuplicateBarcodeError, type Product, type ProductInput } from '@/lib/products';
import { applySpokenItem, type SpokenItem } from '@/lib/voiceInput';
import { useAlert } from '@/i18n/useAlert';

const MAX_BARCODE_LENGTH = 64;

interface ProductFormProps {
  token: string;
  initial: Product | null;
  onSave: (input: ProductInput) => Promise<void>;
  onCancel: () => void;
}

export function ProductForm({ token, initial, onSave, onCancel }: ProductFormProps) {
  const { t, error, setError } = useAlert();
  const [name, setName] = useState(initial?.name ?? '');
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? 1));
  const [unit, setUnit] = useState<Unit>(initial?.unit ?? 'piece');
  const [barcode, setBarcode] = useState(initial?.barcode ?? '');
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

    const trimmedName = name.trim();
    const parsedQuantity = Number(quantity);
    const trimmedBarcode = barcode.trim();

    if (!trimmedName) {
      setError('nameRequired');
      return;
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setError('quantityInvalid');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: trimmedName,
        quantity: parsedQuantity,
        unit,
        barcode: trimmedBarcode,
        photo: photoTouchedRef.current ? (photo ?? '') : null,
      });
    } catch (err) {
      setError(isDuplicateBarcodeError(err) ? 'productBarcodeTaken' : 'saveError');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="animate-fade-in space-y-4">
      <div>
        <label htmlFor="product-form-name" className="field-label">
          {t.productName}
        </label>
        <div className="flex items-center gap-3">
          <input
            id="product-form-name"
            type="text"
            value={name}
            maxLength={200}
            placeholder={t.productNamePlaceholder}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="product-form-quantity" className="field-label">
            {t.quantity}
          </label>
          <input
            id="product-form-quantity"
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
          <label htmlFor="product-form-barcode" className="field-label">
            {t.productBarcode}
          </label>
          <input
            id="product-form-barcode"
            type="text"
            inputMode="numeric"
            value={barcode}
            maxLength={MAX_BARCODE_LENGTH}
            onChange={(event) => setBarcode(event.target.value)}
            className="field"
          />
          <p className="mt-1.5 text-xs text-muted">{t.productBarcodeHint}</p>
        </div>
      </div>

      <div>
        <span className="field-label">{t.unit}</span>
        <UnitSelector value={unit} onChange={setUnit} />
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
          {t.supplierCancel}
        </button>
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {saving ? t.productSaving : t.productSave}
        </button>
      </div>
    </form>
  );
}
