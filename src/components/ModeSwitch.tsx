import { useLanguage } from '@/i18n/useLanguage';

export type ViewMode = 'boss' | 'employee';

interface ModeSwitchProps {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}

export function ModeSwitch({ mode, onChange }: ModeSwitchProps) {
  const { t } = useLanguage();
  const options: { value: ViewMode; label: string }[] = [
    { value: 'boss', label: t.bossMode },
    { value: 'employee', label: t.employeeMode },
  ];

  return (
    <div
      role="group"
      aria-label={t.modeSwitchLabel}
      className="relative grid w-full grid-cols-2 rounded-2xl border border-line/60 bg-surface/60 p-1 shadow-lg shadow-black/5 backdrop-blur-md"
    >
      <span
        aria-hidden="true"
        className={`absolute bottom-1 left-1 top-1 w-[calc(50%-0.25rem)] rounded-xl bg-accent shadow-md shadow-accent/25 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mode === 'employee' ? 'translate-x-full' : 'translate-x-0'
        }`}
      />
      {options.map((option) => {
        const active = option.value === mode;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={`relative z-10 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm ${
              active ? 'text-accent-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
