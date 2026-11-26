import { useEffect, useState } from 'react';
import { ImagePlus, RefreshCw, X } from 'lucide-react';
import { compressProductPhoto, PhotoTooLargeError } from '@/lib/photoCompression';
import type { AlertKey } from '@/i18n/useAlert';
import { useLanguage } from '@/i18n/useLanguage';

interface PhotoPickerProps {
  photo: string | null;
  onChange: (photo: string | null) => void;
  onError: (message: AlertKey | null) => void;
}

export function PhotoPicker({ photo, onChange, onError }: PhotoPickerProps) {
  const { t } = useLanguage();
  const [processing, setProcessing] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    try {
      onChange(await compressProductPhoto(file));
    } catch (err) {
      onError(err instanceof PhotoTooLargeError ? 'photoTooLarge' : 'photoError');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-line/70 bg-ink/5">
        {photo ? (
          <img
            key={photo.length}
            src={photo}
            alt={t.photoPreview}
            className="animate-fade-in h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted">
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <label className="btn-secondary cursor-pointer px-3 py-2 text-xs">
          {processing ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {photo ? t.photoChange : t.photoAdd}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={processing}
            onChange={(event) => {
              handleFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </label>

        {photo && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-medium text-muted transition-colors duration-500 hover:text-danger"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            {t.photoRemove}
          </button>
        )}
      </div>
    </div>
  );
}
