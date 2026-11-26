import { useEffect, useState, type ReactNode } from 'react';
import { Loader2, WifiOff } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  return [online, setOnline] as const;
}

async function probeConnection(): Promise<boolean> {
  if (!navigator.onLine) return false;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4000);
  try {
    await fetch('https://www.gstatic.com/generate_204', {
      method: 'GET',
      cache: 'no-store',
      mode: 'no-cors',
      signal: controller.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

export function ConnectionGate({ children }: { children: ReactNode }) {
  const [online, setOnline] = useOnline();
  const [checking, setChecking] = useState(false);
  const { t } = useLanguage();

  const retry = async () => {
    if (checking) return;
    setChecking(true);
    const started = Date.now();
    try {
      const connected = await probeConnection();
      const remain = 700 - (Date.now() - started);
      if (remain > 0) await new Promise((resolve) => window.setTimeout(resolve, remain));
      setOnline(connected && navigator.onLine);
    } finally {
      setChecking(false);
    }
  };

  if (online) return children;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 pb-[calc(1rem+var(--safe-bottom))] pl-[calc(1rem+var(--safe-left))] pr-[calc(1rem+var(--safe-right))] pt-[calc(1rem+var(--safe-top))]" role="alertdialog" aria-modal="true" aria-labelledby="offline-title">
      <div className="w-full max-w-sm rounded-3xl border border-line/50 bg-surface px-6 py-7 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-bg/70 text-danger">
          <WifiOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 id="offline-title" className="mt-4 text-lg font-semibold text-ink">{t.offlineTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t.offlineBody}</p>
        <button type="button" onClick={() => void retry()} disabled={checking} className="btn-primary mt-5 inline-flex w-full items-center justify-center gap-2">
          {checking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {t.retry}
        </button>
      </div>
    </div>
  );
}
