import { useEffect, useState } from 'react';
import { AlertCircle, Check, Copy, KeyRound, RefreshCw } from 'lucide-react';
import { rotateInviteToken } from '@/lib/workspace';
import { readInvitePin } from '@/lib/localBackend';
import { useAlert } from '@/i18n/useAlert';

interface InviteCardProps {
  token: string;
  onRotated: (token: string) => void;
}

function groupedPin(pin: string): string {
  if (pin.length !== 10) return pin;
  return `${pin.slice(0, 3)} ${pin.slice(3, 6)} ${pin.slice(6)}`;
}

export function InviteCard({ token, onRotated }: InviteCardProps) {
  const { t, error, setError } = useAlert();
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [pin, setPin] = useState(() => readInvitePin(token));

  useEffect(() => {
    setPin(readInvitePin(token));
  }, [token]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    if (!/^\d{10}$/.test(pin)) {
      setError('inviteLoadError');
      return;
    }
    try {
      await navigator.clipboard.writeText(pin);
      setCopied(true);
    } catch {
      setError('inviteLoadError');
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    setError(null);
    try {
      const next = await rotateInviteToken();
      onRotated(next);
      setPin(readInvitePin(next));
    } catch {
      setError('inviteLoadError');
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <section className="animate-fade-in-up rounded-2xl border border-line/60 bg-ink/5 p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold leading-tight text-ink">{t.inviteTitle}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t.inviteSubtitle}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <p className="min-w-0 flex-1 rounded-2xl border border-line/60 bg-ink/5 px-4 py-3 text-center text-2xl font-semibold tracking-[0.28em] text-ink">
          {/^\d{10}$/.test(pin) ? groupedPin(pin) : t.inviteLoadError}
        </p>
        <button type="button" onClick={handleCopy} className="btn-primary shrink-0 sm:px-4">
          <span className="relative flex h-4 w-4 items-center justify-center" aria-hidden="true">
            <Copy
              className={`absolute h-4 w-4 transition-all duration-300 ${copied ? 'scale-50 opacity-0' : 'scale-100 opacity-100'}`}
            />
            <Check
              className={`absolute h-4 w-4 transition-all duration-300 ${copied ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}
            />
          </span>
          {copied ? t.copied : t.copyLink}
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-line/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">{t.regenerateHint}</p>
        <button
          type="button"
          onClick={handleRegenerate}
          disabled={regenerating}
          className="btn-secondary shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} aria-hidden="true" />
          {regenerating ? t.regenerating : t.regenerateLink}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-danger-bg/60 px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </section>
  );
}
