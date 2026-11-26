import { useState, type FormEvent } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import type { Supplier, SupplierInput } from '@/lib/suppliers';
import { useAlert } from '@/i18n/useAlert';
import { normalizePhone } from '@/lib/phone';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

interface SupplierFormProps {
  initial: Supplier | null;
  onSave: (input: SupplierInput) => Promise<void>;
  onCancel: () => void;
}

export function SupplierForm({ initial, onSave, onCancel }: SupplierFormProps) {
  const { t, error, setError } = useAlert();
  const [name, setName] = useState(initial?.name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const input: SupplierInput = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      notes: notes.trim(),
    };
    if (!input.name) {
      setError('supplierNameRequired');
      return;
    }
    if (input.phone && !normalizePhone(input.phone)) {
      setError('supplierPhoneInvalid');
      return;
    }
    if (input.email && !EMAIL_PATTERN.test(input.email)) {
      setError('supplierEmailInvalid');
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
        <label htmlFor="supplier-name" className="field-label">
          {t.supplierName}
        </label>
        <input
          id="supplier-name"
          type="text"
          value={name}
          maxLength={200}
          onChange={(event) => setName(event.target.value)}
          className="field"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="supplier-phone" className="field-label">
            {t.supplierPhone}
          </label>
          <input
            id="supplier-phone"
            type="tel"
            value={phone}
            maxLength={50}
            onChange={(event) => setPhone(event.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="supplier-email" className="field-label">
            {t.supplierEmail}
          </label>
          <input
            id="supplier-email"
            type="email"
            value={email}
            maxLength={200}
            onChange={(event) => setEmail(event.target.value)}
            className="field"
          />
        </div>
      </div>

      <div>
        <label htmlFor="supplier-notes" className="field-label">
          {t.supplierNotes}
        </label>
        <textarea
          id="supplier-notes"
          value={notes}
          maxLength={1000}
          rows={3}
          onChange={(event) => setNotes(event.target.value)}
          className="field resize-none"
        />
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
          {saving ? t.supplierSaving : t.supplierSave}
        </button>
      </div>
    </form>
  );
}
