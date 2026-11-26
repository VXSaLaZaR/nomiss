import { useState, type FormEvent } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAlert } from '@/i18n/useAlert';
import type { StockBrand, StockInput } from '@/lib/stocks';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

interface StockFormProps {
  initial: StockBrand | null;
  onSave: (input: StockInput) => Promise<void>;
  onCancel: () => void;
}

export function BrandForm({ initial, onSave, onCancel }: StockFormProps) {
  const { t, error, setError } = useAlert();
  const [name, setName] = useState(initial?.name ?? '');
  const [contact, setContact] = useState(initial?.contact_name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const input: StockInput = {
      name: name.trim(),
      contact: contact.trim(),
      phone: phone.trim(),
      email: email.trim(),
    };
    if (!input.name) {
      setError('brandNameRequired');
      return;
    }
    if (input.email && !EMAIL_PATTERN.test(input.email)) {
      setError('brandEmailInvalid');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(input);
    } catch {
      setError('saveError');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="animate-fade-in space-y-4">
      <div>
        <label htmlFor="stock-brand" className="field-label">
          {t.brandName}
        </label>
        <input
          id="stock-brand"
          type="text"
          value={name}
          maxLength={200}
          onChange={(event) => setName(event.target.value)}
          className="field"
        />
      </div>

      <div>
        <label htmlFor="stock-contact" className="field-label">
          {t.brandContact}
        </label>
        <input
          id="stock-contact"
          type="text"
          value={contact}
          maxLength={120}
          onChange={(event) => setContact(event.target.value)}
          className="field"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="stock-phone" className="field-label">
            {t.brandPhone}
          </label>
          <input
            id="stock-phone"
            type="tel"
            value={phone}
            maxLength={50}
            onChange={(event) => setPhone(event.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="stock-email" className="field-label">
            {t.brandEmail}
          </label>
          <input
            id="stock-email"
            type="email"
            value={email}
            maxLength={200}
            onChange={(event) => setEmail(event.target.value)}
            className="field"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="animate-fade-in-up flex items-center gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} disabled={saving} className="btn-secondary flex-1">
          {t.brandCancel}
        </button>
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {saving ? t.brandSaving : t.brandSave}
        </button>
      </div>
    </form>
  );
}
