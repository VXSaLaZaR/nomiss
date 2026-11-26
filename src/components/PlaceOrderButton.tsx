import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2, Send } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { showInterstitialAd } from '@/services/admob';

interface PlaceOrderButtonProps {
  count: number;
  onPlaceOrder: () => Promise<void>;
}

type Phase = 'idle' | 'confirming' | 'submitting';
type Notice = { kind: 'success' | 'error'; text: string };

const NOTICE_MS = 4000;

export function PlaceOrderButton({ count, onPlaceOrder }: PlaceOrderButtonProps) {
  const { t } = useLanguage();
  const [phase, setPhase] = useState<Phase>('idle');
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleConfirm = async () => {
    setPhase('submitting');
    try {
      await onPlaceOrder();
      setNotice({ kind: 'success', text: t.placeOrderSuccess(count) });
      void showInterstitialAd();
    } catch {
      setNotice({ kind: 'error', text: t.placeOrderError });
    } finally {
      setPhase('idle');
    }
  };

  return (
    <section className="space-y-3">
      {phase === 'confirming' ? (
        <div className="glass-card animate-fade-in-up p-5 sm:p-6">
          <p className="font-semibold text-ink">{t.placeOrderConfirmTitle}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t.placeOrderConfirmText}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setPhase('idle')} className="btn-secondary">
              {t.cancel}
            </button>
            <button type="button" onClick={handleConfirm} className="btn-primary">
              {t.placeOrderConfirmYes}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPhase('confirming')}
          disabled={count === 0 || phase === 'submitting'}
          className="btn-primary w-full py-4 text-base"
        >
          {phase === 'submitting' ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-5 w-5" aria-hidden="true" />
          )}
          {t.placeOrder}
        </button>
      )}

      {count === 0 && phase === 'idle' && !notice && (
        <p className="px-1 text-center text-xs text-muted">{t.placeOrderEmpty}</p>
      )}

      {notice && (
        <p
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`animate-fade-in-up flex items-center gap-2 rounded-2xl px-4 py-3 text-sm ${
            notice.kind === 'success' ? 'bg-accent/15 text-accent' : 'bg-danger-bg/70 text-danger'
          }`}
        >
          {notice.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {notice.text}
        </p>
      )}
    </section>
  );
}
