import { UNITS, type Unit } from '@/lib/missingItems';
import { useLanguage } from '@/i18n/useLanguage';

interface UnitSelectorProps {
  value: Unit;
  onChange: (unit: Unit) => void;
}

export function UnitSelector({ value, onChange }: UnitSelectorProps) {
  const { t } = useLanguage();

  return (
    <div role="radiogroup" aria-label={t.unit} className="relative grid h-10 grid-cols-3 rounded-2xl border border-line bg-surface/60 p-1 sm:h-[50px]">
      <span
        aria-hidden="true"
        style={{ transform: `translateX(${UNITS.indexOf(value) * 100}%)` }}
        className="absolute bottom-1 left-1 top-1 w-[calc((100%-0.5rem)/3)] rounded-xl bg-accent shadow-md shadow-accent/20 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
      {UNITS.map((unit) => {
        const active = value === unit;
        return (
          <button
            key={unit}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(unit)}
            className={`relative z-10 flex h-full min-w-0 items-center justify-center truncate rounded-xl px-1 text-xs font-semibold transition-colors duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm ${
              active ? 'text-accent-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {t.units[unit]}
          </button>
        );
      })}
    </div>
  );
}
