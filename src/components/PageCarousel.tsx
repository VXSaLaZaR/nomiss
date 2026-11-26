import { useRef, type ReactNode, type TouchEvent } from 'react';

export interface CarouselPage {
  id: string;
  label: string;
  content: ReactNode;
}

interface PageCarouselProps {
  pages: CarouselPage[];
  index: number;
  onIndexChange: (index: number) => void;
  dotsLabel: string;
  animated?: boolean;
  contentHidden?: boolean;
}

const SWIPE_THRESHOLD_PX = 50;

export function PageCarousel({ pages, index, onIndexChange, dotsLabel, animated = true, contentHidden = false }: PageCarouselProps) {
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    const end = event.changedTouches[0]?.clientX;
    if (start === null || end === undefined) return;

    const delta = end - start;
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
    if (delta < 0) onIndexChange(Math.min(index + 1, pages.length - 1));
    else onIndexChange(Math.max(index - 1, 0));
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {contentHidden ? (
        <div className="min-h-0 flex-1" />
      ) : (
      <div
        className="min-h-0 flex-1 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          data-page-motion={animated ? 'animated' : 'instant'}
          className={`flex h-full ${animated ? 'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]' : 'transition-none'}`}
          style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
        >
          {pages.map((page, pageIndex) => {
            const active = pageIndex === index;
            return (
              <div
                key={page.id}
                aria-hidden={!active}
                className={`h-full min-h-0 w-full min-w-0 max-w-full shrink-0 ${
                  active ? '' : 'pointer-events-none overflow-hidden opacity-0'
                }`}
              >
                <div className="h-full min-h-0 overflow-hidden">
                  {page.content}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      <nav aria-label={dotsLabel} className="pointer-events-none fixed inset-x-0 bottom-[calc(0.75rem+var(--safe-bottom))] z-30 flex justify-center pl-[var(--safe-left)] pr-[var(--safe-right)]">
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-line/50 bg-surface/80 px-1.5 py-1 shadow-lg shadow-black/10 backdrop-blur-md">
          {pages.map((page, pageIndex) => {
            const active = pageIndex === index;
            return (
              <button
                key={page.id}
                type="button"
                onClick={() => onIndexChange(pageIndex)}
                aria-label={page.label}
                aria-current={active ? 'page' : undefined}
                className="flex h-10 w-9 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 rounded-full ${animated ? 'transition-all duration-700 ease-out' : 'transition-none'} ${
                    active ? 'w-5 bg-accent' : 'w-2 bg-muted/60 hover:bg-muted'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
