import { languageLocale } from '@/i18n/languages';
import type { Language } from '@/i18n/translations';

function localeFor(language: Language): string {
  return languageLocale(language);
}

export function formatTime(isoDate: string, language: Language): string {
  return new Date(isoDate).toLocaleTimeString(localeFor(language), {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTime(isoDate: string, language: Language): string {
  return new Date(isoDate).toLocaleString(localeFor(language), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
