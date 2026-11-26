import { Check } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { useTheme } from '@/theme/useTheme';
import { THEME_IDS, type ThemeId } from '@/theme/themes';

const SWATCHES: Record<ThemeId, string> = {
  amoled: 'linear-gradient(160deg, #000000 0%, #0c4a6e 100%)',
  midnight: 'linear-gradient(135deg, #0a1a36 0%, #2b5ea8 100%)',
  slate: 'linear-gradient(140deg, #e2e8f0 0%, #94a3b8 100%)',
  emerald: 'linear-gradient(135deg, #04261f 0%, #34d399 100%)',
  light: 'linear-gradient(135deg, #ffffff 0%, #5eead4 100%)',
};

export function ThemePicker() {
  const { t } = useLanguage();
  const { theme, setTheme } = useTheme();

  return (
    <div role="radiogroup" aria-label={t.themeSection} className="grid grid-cols-1 gap-2">
      {THEME_IDS.map((id) => {
        const active = id === theme;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(id)}
            className={`group flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left text-sm font-medium transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              active
                ? 'border-accent bg-accent/10 text-ink'
                : 'border-line/60 text-muted hover:border-accent/50 hover:bg-ink/5 hover:text-ink'
            }`}
          >
            <span
              className="h-7 w-7 shrink-0 rounded-full border border-white/20 shadow-inner"
              style={{ background: SWATCHES[id] }}
              aria-hidden="true"
            />
            <span className="flex-1 leading-snug">{t.themes[id]}</span>
            <Check
              className={`h-4 w-4 shrink-0 text-accent ${active ? 'opacity-100' : 'opacity-0'}`}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
