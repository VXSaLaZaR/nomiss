import { useSyncExternalStore } from 'react';

export const INDIVIDUAL_PLAN_IDS = ['free', 'entry', 'mid', 'premium'] as const;
export const CORPORATE_PLAN_IDS = ['team12', 'team25'] as const;
export const PLAN_IDS = [...INDIVIDUAL_PLAN_IDS, ...CORPORATE_PLAN_IDS] as const;

export type PlanId = (typeof PLAN_IDS)[number];
export type PlanGroup = 'individual' | 'corporate';

export const PLAN_BADGE: Record<PlanId, string> = {
  free: 'bg-transparent text-[#d6f3ff] [text-shadow:0_0_6px_rgb(214_243_255/0.85)]',
  entry: 'bg-transparent text-[#00e5ff] [text-shadow:0_0_6px_rgb(0_229_255/0.85)]',
  mid: 'bg-transparent text-[#00ff9f] [text-shadow:0_0_6px_rgb(0_255_159/0.85)]',
  premium: 'bg-transparent text-[#ffd000] [text-shadow:0_0_6px_rgb(255_208_0/0.85)]',
  team12: 'bg-transparent text-[#c4b5fd] [text-shadow:0_0_6px_rgb(196_181_253/0.85)]',
  team25: 'bg-transparent text-[#fb7185] [text-shadow:0_0_6px_rgb(251_113_133/0.85)]',
};

const STORAGE_KEY = 'nomiss:plan';
export const PLAN_LIMIT_EVENT = 'nomiss-plan-limit';
const planListeners = new Set<() => void>();

const LIMITS: Record<PlanId, number | null> = {
  free: 2,
  entry: 2,
  mid: 5,
  premium: null,
  team12: 12,
  team25: 25,
};

function isPlanId(value: string | null): value is PlanId {
  return !!value && (PLAN_IDS as readonly string[]).includes(value);
}

export function readPlan(): PlanId {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isPlanId(stored) ? stored : 'free';
  } catch {
    return 'free';
  }
}

export function selectPlan(plan: PlanId) {
  localStorage.setItem(STORAGE_KEY, plan);
  planListeners.forEach((listener) => listener());
}

export function employeeLimit(plan: PlanId): number | null {
  return LIMITS[plan];
}

export function permissionsLocked(plan: PlanId): boolean {
  return plan === 'free';
}

// Paket 2 (team25) matches Paket 1 (team12): permission boxes stay open and ads stay off. Only the employee cap differs (25 vs 12).
const AD_FREE_PLANS: readonly PlanId[] = ['premium', 'team12', 'team25'];

export function adsDisabled(plan: PlanId): boolean {
  return AD_FREE_PLANS.includes(plan);
}

export function bannerOnPage(plan: PlanId, pageIndex: number): boolean {
  if (plan === 'free') return true;
  if (plan === 'mid') return pageIndex === 1 || pageIndex === 3;
  return false;
}

export function interstitialEnabled(plan: PlanId): boolean {
  return plan === 'free' || plan === 'entry';
}

export function pageTransitionAnimated(plan: PlanId): boolean {
  return plan !== 'mid';
}

export function planGroup(plan: PlanId): PlanGroup {
  return (CORPORATE_PLAN_IDS as readonly string[]).includes(plan) ? 'corporate' : 'individual';
}

export function notifyPlanLimit() {
  window.dispatchEvent(new Event(PLAN_LIMIT_EVENT));
}

export function subscribePlan(listener: () => void): () => void {
  planListeners.add(listener);
  return () => planListeners.delete(listener);
}

export function usePlan(): PlanId {
  return useSyncExternalStore(
    (listener) => {
      planListeners.add(listener);
      const onStorage = () => listener();
      window.addEventListener('storage', onStorage);
      return () => {
        planListeners.delete(listener);
        window.removeEventListener('storage', onStorage);
      };
    },
    readPlan,
    readPlan,
  );
}
