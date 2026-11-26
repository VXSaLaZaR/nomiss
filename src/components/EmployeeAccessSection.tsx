import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Users } from 'lucide-react';
import { useAlert } from '@/i18n/useAlert';
import { getDeviceId, readEmployeeName, saveEmployeeName } from '@/lib/activity';
import { clearPendingJoin, pollEmployeeJoin, readPendingJoin, requestEmployeeJoin } from '@/lib/localBackend';
import { PLAN_LIMIT_EVENT } from '@/lib/plan';

interface EmployeeAccessSectionProps {
  token: string | null;
  onConnect: (token: string) => void;
  onDisconnect: () => void;
}

export function EmployeeAccessSection({ token, onConnect, onDisconnect }: EmployeeAccessSectionProps) {
  const { t, error, setError } = useAlert();
  const [value, setValue] = useState('');
  const [joining, setJoining] = useState(false);
  const [pending, setPending] = useState(() => !token && !!readPendingJoin());
  const [employeeName, setEmployeeName] = useState(readEmployeeName);

  useEffect(() => {
    if (token || !pending) return;
    let active = true;
    const look = () => {
      void pollEmployeeJoin(getDeviceId())
        .then((result) => {
          if (!active) return;
          if (result.status === 'approved' && result.accessKey) {
            setPending(false);
            onConnect(result.accessKey);
            return;
          }
          if (result.status === 'rejected') {
            setPending(false);
            setError('joinRejected');
          }
        })
        .catch(() => undefined);
    };
    look();
    const timer = window.setInterval(look, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [token, pending, onConnect, setError]);

  useEffect(() => {
    const showLimit = () => setError('planUpgrade');
    window.addEventListener(PLAN_LIMIT_EVENT, showLimit);
    return () => window.removeEventListener(PLAN_LIMIT_EVENT, showLimit);
  }, [setError]);

  const nameField = (
    <div>
      <label htmlFor="employee-name-input" className="field-label">
        {t.employeeNameLabel}
      </label>
      <input
        id="employee-name-input"
        type="text"
        value={employeeName}
        onChange={(event) => {
          setEmployeeName(event.target.value);
          saveEmployeeName(event.target.value);
        }}
        maxLength={60}
        autoComplete="name"
        className="field"
      />
      <p className="mt-1.5 text-xs leading-relaxed text-muted">{t.employeeNameHint}</p>
    </div>
  );

  if (pending && !token) {
    return (
      <div className="space-y-4">
        {nameField}
        <p role="status" className="rounded-2xl border border-line/60 bg-ink/5 px-4 py-3 text-sm leading-relaxed text-ink">
          {t.joinPending}
        </p>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            clearPendingJoin();
            setPending(false);
          }}
        >
          {t.disconnect}
        </button>
      </div>
    );
  }

  if (token) {
    return (
      <div className="space-y-4">
        {nameField}
        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line/60 bg-ink/5 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Users className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-ink">{t.connectedNote}</p>
          </div>
          <button type="button" onClick={onDisconnect} className="btn-secondary shrink-0 px-3 py-2 text-xs">
            {t.disconnect}
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const pin = value.replace(/\D/g, '');
    const name = employeeName.trim();
    if (!name) {
      setError('joinNameRequired');
      return;
    }
    if (!/^\d{10}$/.test(pin)) {
      setError('invalidLink');
      return;
    }
    setJoining(true);
    setError(null);
    void requestEmployeeJoin(pin, name, getDeviceId())
      .then((result) => {
        if (result.status === 'approved' && result.accessKey) onConnect(result.accessKey);
        else setPending(true);
      })
      .catch((caught: unknown) => {
        const message = caught instanceof Error ? caught.message : '';
        if (message === 'invalid_invite') setError('inviteInvalid');
        else if (message === 'rate_limited') setError('inviteRateLimited');
        else setError('inviteLoadError');
      })
      .finally(() => setJoining(false));
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {nameField}
      <div>
        <p className="text-sm leading-relaxed text-muted">{t.connectSubtitle}</p>
      </div>
      <label htmlFor="invite-input" className="sr-only">
        {t.connectPlaceholder}
      </label>
      <input
        id="invite-input"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={(event) => setValue(event.target.value.replace(/\D/g, '').slice(0, 10))}
        placeholder={t.connectPlaceholder}
        maxLength={10}
        className="field text-center tracking-[0.28em]"
      />

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      <button type="submit" className="btn-primary w-full" disabled={joining}>
        {t.connectButton}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </form>
  );
}
