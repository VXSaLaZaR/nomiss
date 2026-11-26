import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { filterLanguages, languageOption, type Language } from '@/i18n/languages';
import { useLanguage } from '@/i18n/useLanguage';

export function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const selected = languageOption(language);
  const matches = filterLanguages(query);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();

    const handlePointer = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    return () => document.removeEventListener('mousedown', handlePointer);
  }, [open]);

  const choose = (code: Language) => {
    setLanguage(code);
    setOpen(false);
    setQuery('');
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-label={t.languageToggleLabel}
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line/60 bg-ink/5 px-4 py-3 text-left transition-colors duration-300 hover:border-accent/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/30"
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-ink">{selected.nativeName}</span>
          <span className="block truncate text-xs text-muted">{selected.englishName}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-20 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_60px_-24px_rgb(0_0_0/0.6)]">
          <div className="relative border-b border-line/60 p-2">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.languageSearch}
              aria-label={t.languageSearch}
              className="field pl-10"
            />
          </div>
          <ul id={listId} role="listbox" aria-label={t.languageToggleLabel} className="max-h-64 overflow-y-auto p-1">
            {matches.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted">{t.languageNoMatch}</li>
            ) : (
              matches.map((option) => {
                const active = option.code === language;
                return (
                  <li key={option.code} role="presentation">
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => choose(option.code)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        active ? 'bg-accent text-accent-ink' : 'text-ink hover:bg-ink/5'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{option.nativeName}</span>
                        <span className={`block truncate text-xs ${active ? 'text-accent-ink/80' : 'text-muted'}`}>
                          {option.englishName}
                        </span>
                      </span>
                      {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
