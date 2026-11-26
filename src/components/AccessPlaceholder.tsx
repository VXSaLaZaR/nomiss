import { Loader2, Settings, Users } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';

interface AccessPlaceholderProps {
  loading: boolean;
  onOpenSettings: () => void;
}

export function AccessPlaceholder({ loading, onOpenSettings }: AccessPlaceholderProps) {
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        {t.workspaceLoading}
      </div>
    );
  }

  return (
    <div className="glass-card animate-fade-in-up flex flex-col items-center gap-5 px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 text-accent">
        <Users className="h-7 w-7" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h2 className="text-lg font-bold leading-tight text-ink">{t.noAccessTitle}</h2>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted">{t.noAccessText}</p>
      </div>
      <button type="button" onClick={onOpenSettings} className="btn-secondary">
        <Settings className="h-4 w-4" aria-hidden="true" />
        {t.openSettings}
      </button>
    </div>
  );
}
