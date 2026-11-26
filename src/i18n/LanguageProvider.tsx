import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { languageLocale, type Language } from '@/i18n/languages';
import { translations, type Translations } from '@/i18n/translations';
import { LanguageContext, type LanguageContextValue } from '@/i18n/useLanguage';

function bundled(language: Language): Translations | null {
  return language === 'tr' || language === 'en' ? translations[language] : null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('tr');
  const [t, setT] = useState<Translations>(translations.tr);

  useEffect(() => {
    document.documentElement.lang = languageLocale(language);
    document.documentElement.setAttribute('translate', 'no');
    const ready = bundled(language);
    if (ready) {
      setT(ready);
      return;
    }
    let active = true;
    void import('@/i18n/fromPack').then(({ translationsFor }) => {
      if (active) setT(translationsFor(language));
    });
    return () => {
      active = false;
    };
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => ({ language, setLanguage, t }), [language, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
