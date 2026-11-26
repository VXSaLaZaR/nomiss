import { useCallback, useState } from 'react';
import { useLanguage } from '@/i18n/useLanguage';
import type { Translations } from '@/i18n/translations';

export type AlertKey = {
  [K in keyof Translations]: Translations[K] extends string ? K : never;
}[keyof Translations];

export function useAlert() {
  const { t } = useLanguage();
  const [key, setKey] = useState<AlertKey | null>(null);
  const setError = useCallback((next: AlertKey | null) => {
    setKey(next);
  }, []);
  return { t, error: key ? t[key] : null, setError };
}
