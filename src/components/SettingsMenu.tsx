import { useState } from 'react';
import { Settings, X } from 'lucide-react';
import type { AppSession } from '@/lib/supabase';
import { EmployeeAccessSection } from '@/components/EmployeeAccessSection';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Modal } from '@/components/Modal';
import { PlanPicker } from '@/components/PlanPicker';
import { ModeSwitch, type ViewMode } from '@/components/ModeSwitch';
import { OwnerAccessSection } from '@/components/OwnerAccessSection';
import { ThemePicker } from '@/components/ThemePicker';
import type { OwnerWorkspace } from '@/hooks/useOwnerWorkspace';
import { deleteAccount } from '@/lib/auth';
import { useLanguage } from '@/i18n/useLanguage';

interface SettingsMenuProps {
  active: boolean;
  onOpen: () => void;
  onClose: () => void;
}

export function SettingsMenu({ active, onOpen, onClose }: SettingsMenuProps) {
  const { t } = useLanguage();

  return (
    <button
      type="button"
      onClick={active ? onClose : onOpen}
      aria-label={t.settings}
      aria-pressed={active}
      className={`btn-icon border border-line/60 bg-surface/60 backdrop-blur-md ${
        active ? 'rotate-90 text-ink' : ''
      } transition-transform duration-700 ease-out`}
    >
      {active ? <X className="h-5 w-5" aria-hidden="true" /> : <Settings className="h-5 w-5" aria-hidden="true" />}
    </button>
  );
}

interface SettingsPageProps {
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  session: AppSession | null;
  owner: OwnerWorkspace;
  inviteToken: string | null;
  onInviteTokenChange: (token: string | null) => void;
}

export function SettingsPage({
  mode,
  onModeChange,
  session,
  owner,
  inviteToken,
  onInviteTokenChange,
}: SettingsPageProps) {
  const { t } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const closeConfirm = () => {
    if (deleting) return;
    setConfirming(false);
    setPassword('');
    setError(null);
  };

  const confirmDelete = async () => {
    if (deleting || password.length === 0) return;
    setDeleting(true);
    setError(null);
    try {
      const result = await deleteAccount(password);
      if (result === 'invalid') {
        setError(t.passwordInvalid);
        return;
      }
      if (result === 'removed') {
        onInviteTokenChange(null);
        onModeChange('boss');
        setConfirming(false);
        setPassword('');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="h-full min-h-0 overflow-y-auto overscroll-contain">
      <h2 className="text-base font-semibold leading-tight text-ink">{t.settings}</h2>

      <section className="mt-6">
        <SectionTitle>{t.modeSection}</SectionTitle>
        <ModeSwitch mode={mode} onChange={onModeChange} />
      </section>

      <section className="mt-8 border-t border-line/60 pt-6">
        <SectionTitle>{mode === 'boss' ? t.ownerAccessTitle : t.employeeAccessTitle}</SectionTitle>
        {mode === 'boss' ? (
          <OwnerAccessSection email={session?.user.email ?? ''} owner={owner} />
        ) : (
          <EmployeeAccessSection
            token={inviteToken}
            onConnect={onInviteTokenChange}
            onDisconnect={() => onInviteTokenChange(null)}
          />
        )}
      </section>

      <section className="mt-8 border-t border-line/60 pt-6">
        <SectionTitle>{t.languageSection}</SectionTitle>
        <LanguageToggle />
      </section>

      <section className="mt-8 border-t border-line/60 pt-6">
        <SectionTitle>{t.planSection}</SectionTitle>
        <PlanPicker />
      </section>

      <section className="mt-8 border-t border-line/60 pt-6">
        <SectionTitle>{t.themeSection}</SectionTitle>
        <ThemePicker />
      </section>

      <div className="mt-8 flex justify-center border-t border-line/60 pt-6">
        <button type="button" onClick={() => setConfirming(true)} className="btn-danger">
          {t.deleteAccount}
        </button>
      </div>

      {confirming && (
        <Modal title={t.deleteAccount} onClose={closeConfirm}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void confirmDelete();
            }}
          >
            <p className="text-sm leading-relaxed text-muted">{t.deleteAccountConfirm}</p>
            <label htmlFor="delete-account-password" className="field-label mt-4">
              {t.password}
            </label>
            <input
              id="delete-account-password"
              type="password"
              autoComplete="current-password"
              value={password}
              disabled={deleting}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError(null);
              }}
              className="field"
            />
            {error && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {error}
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={closeConfirm} disabled={deleting} className="btn-secondary flex-1">
                {t.cancel}
              </button>
              <button type="submit" disabled={deleting || password.length === 0} className="btn-danger flex-1">
                {t.deleteAccount}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{children}</h3>;
}
