import { createContext, useContext } from 'react';
import { translations, type Language, type Translations } from '@/i18n/translations';

export interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translations;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) {
    return { language: 'tr', setLanguage: () => {}, t: translations.tr };
  }
  return value;
}
