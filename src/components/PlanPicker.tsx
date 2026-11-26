import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import {
  CORPORATE_PLAN_IDS,
  INDIVIDUAL_PLAN_IDS,
  PLAN_BADGE,
  planGroup,
  selectPlan,
  usePlan,
  type PlanGroup,
  type PlanId,
} from '@/lib/plan';
import { purchaseSubscription, restoreSubscriptions, subscriptionPlan } from '@/services/revenuecat';

const GROUPS: PlanGroup[] = ['individual', 'corporate'];

export function PlanPicker() {
  const { t } = useLanguage();
  const plan = usePlan();
  const [group, setGroup] = useState<PlanGroup>(() => planGroup(plan));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const ids = group === 'corporate' ? CORPORATE_PLAN_IDS : INDIVIDUAL_PLAN_IDS;
  const nativeStore = Capacitor.isNativePlatform();

  const choosePlan = async (id: PlanId) => {
    if (busy) return;
    setNotice(null);
    if (!subscriptionPlan(id)) {
      selectPlan('free');
      return;
    }
    if (id === plan) {
      setNotice(t.planCurrent);
      return;
    }
    if (!nativeStore) {
      setNotice(t.planPurchaseUnavailable);
      return;
    }
    setBusy(true);
    const result = await purchaseSubscription(id);
    setBusy(false);
    if (result === 'failed') setNotice(t.planPurchaseFailed);
    if (result === 'unavailable') setNotice(t.planPurchaseUnavailable);
  };

  const restore = async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    const result = await restoreSubscriptions();
    setBusy(false);
    if (result === 'ok') setNotice(t.planRestoreDone);
    else if (result === 'unavailable') setNotice(t.planPurchaseUnavailable);
    else setNotice(t.planPurchaseFailed);
  };

  return (
    <div>
      <div className="relative grid grid-cols-2 rounded-2xl bg-ink/5 p-1" role="tablist" aria-label={t.planSection}>
        <span
          className={`pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-xl bg-surface shadow-[0_8px_20px_-12px_rgb(0_0_0/0.45)] transition-transform duration-300 ease-out ${
            group === 'corporate' ? 'translate-x-full' : 'translate-x-0'
          }`}
          aria-hidden="true"
        />
        {GROUPS.map((id) => {
          const selected = id === group;
          const label = id === 'corporate' ? t.planCorporate : t.planIndividual;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setGroup(id)}
              className={`relative z-10 rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                selected ? 'text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div key={group} role="radiogroup" aria-label={t.planSection} className="mt-3 grid grid-cols-1 gap-2">
        {ids.map((id, cardIndex) => {
          const active = id === plan;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => void choosePlan(id)}
              disabled={busy}
              style={{ animationDelay: `${cardIndex * 45}ms` }}
              className={`group flex w-full animate-plan-in items-center gap-3 rounded-2xl border px-3 py-2.5 text-left text-sm font-medium transition-colors duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                active
                  ? 'border-accent bg-accent/10 text-ink'
                  : 'border-line/60 text-muted hover:border-accent/50 hover:bg-ink/5 hover:text-ink'
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className={`block bg-transparent font-semibold leading-snug ${PLAN_BADGE[id]}`}>{t.planNames[id]}</span>
                <span className="mt-0.5 block text-xs font-normal leading-relaxed text-muted">{t.planDetails[id]}</span>
              </span>
              <Check
                className={`h-4 w-4 shrink-0 text-accent transition-all duration-300 ${
                  active ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
      {notice && <p className="mt-3 text-sm text-muted">{notice}</p>}
      {nativeStore && (
        <button
          type="button"
          onClick={() => void restore()}
          disabled={busy}
          className="mt-3 w-full text-center text-sm font-medium text-accent transition-opacity duration-200 hover:opacity-80 focus:outline-none focus-visible:underline disabled:opacity-60"
        >
          {t.planRestore}
        </button>
      )}
    </div>
  );
}
