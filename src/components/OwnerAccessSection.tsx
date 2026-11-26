import { Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { AuthForm } from '@/components/AuthForm';
import type { OwnerWorkspace } from '@/hooks/useOwnerWorkspace';
import { signOutUser } from '@/lib/auth';
import { useLanguage } from '@/i18n/useLanguage';

interface OwnerAccessSectionProps {
  email: string;
  owner: OwnerWorkspace;
}

export function OwnerAccessSection({ email, owner }: OwnerAccessSectionProps) {
  const { t } = useLanguage();
  const { state } = owner;

  if (state.status === 'signedOut') return <AuthForm />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-line/60 bg-ink/5 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs text-muted">{t.signedInAs}</p>
            <p className="truncate text-sm font-medium text-ink">{email}</p>
          </div>
        </div>
        <button type="button" onClick={() => signOutUser()} className="btn-secondary shrink-0 px-3 py-2 text-xs">
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          {t.signOut}
        </button>
      </div>

      {state.status === 'loading' && (
        <div className="flex items-center justify-center gap-3 py-6 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t.workspaceLoading}
        </div>
      )}

      {state.status === 'error' && (
        <p role="alert" className="rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          {t.inviteLoadError}
        </p>
      )}
    </div>
  );
}
