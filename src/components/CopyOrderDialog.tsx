import { Layers, Replace } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { useLanguage } from '@/i18n/useLanguage';
import type { CopyMode } from '@/lib/orderPackages';

interface CopyOrderDialogProps {
  conflictCount: number;
  busy: boolean;
  onChoose: (mode: CopyMode) => void;
  onClose: () => void;
}

export function CopyOrderDialog({ conflictCount, busy, onChoose, onClose }: CopyOrderDialogProps) {
  const { t } = useLanguage();

  const options: { mode: CopyMode; label: string; hint: string; icon: typeof Layers }[] = [
    { mode: 'add', label: t.copyModeAdd, hint: t.copyModeAddHint, icon: Layers },
    { mode: 'replace', label: t.copyModeReplace, hint: t.copyModeReplaceHint, icon: Replace },
  ];

  return (
    <Modal title={t.copyConflictTitle} onClose={onClose}>
      <p className="text-sm leading-relaxed text-muted">{t.copyConflictText(conflictCount)}</p>
      <div className="mt-5 grid gap-3">
        {options.map(({ mode, label, hint, icon: Icon }) => (
          <button
            key={mode}
            type="button"
            onClick={() => onChoose(mode)}
            disabled={busy}
            className="flex items-start gap-3 rounded-2xl border border-line/70 bg-ink/5 p-4 text-left transition-colors duration-500 hover:border-accent/60 hover:bg-accent/10 disabled:opacity-60"
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-ink">{label}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted">{hint}</span>
            </span>
          </button>
        ))}
      </div>
      <button type="button" onClick={onClose} disabled={busy} className="btn-secondary mt-4 w-full">
        {t.cancel}
      </button>
    </Modal>
  );
}
