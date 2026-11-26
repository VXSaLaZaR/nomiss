import { Capacitor } from '@capacitor/core';
import { Purchases, type PurchasesPackage } from '@revenuecat/purchases-capacitor';
import type { CustomerInfo } from '@revenuecat/purchases-typescript-internal-esm';
import { readPlan, selectPlan, type PlanId } from '@/lib/plan';

const STORE_PLANS: { plan: Exclude<PlanId, 'free'>; names: string[] }[] = [
  { plan: 'premium', names: ['premium'] },
  { plan: 'team25', names: ['team25', 'paket2', 'corporate2', 'kurumsal2'] },
  { plan: 'team12', names: ['team12', 'paket1', 'corporate1', 'kurumsal1'] },
  { plan: 'mid', names: ['mid', 'elite'] },
  { plan: 'entry', names: ['entry', 'standart', 'standard'] },
];

let configured = false;
let listening = false;
let signedInId: string | null = null;

export type PurchaseResult = 'ok' | 'cancelled' | 'unavailable' | 'failed';

function publicKey(): string {
  const platform = Capacitor.getPlatform();
  const specific = platform === 'ios' ? import.meta.env.VITE_REVENUECAT_IOS_API_KEY : import.meta.env.VITE_REVENUECAT_ANDROID_API_KEY;
  const key = (specific || import.meta.env.VITE_REVENUECAT_API_KEY || '').trim();
  if (!key) return '';
  if (key.startsWith('sk_')) {
    console.error('[RevenueCat] yapılandırma hatası: gizli anahtar uygulamaya konamaz');
    return '';
  }
  return key;
}

function compact(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function aliases(value: string): Set<string> {
  const parts = value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const found = new Set(parts);
  for (let index = 0; index < parts.length - 1; index += 1) found.add(parts[index] + parts[index + 1]);
  found.add(parts.join(''));
  return found;
}

function named(value: string, names: string[]): boolean {
  const found = aliases(value);
  return names.some((name) => found.has(compact(name)));
}

function planFromLabel(value: string): Exclude<PlanId, 'free'> | null {
  return STORE_PLANS.find((row) => named(value, row.names))?.plan ?? null;
}

function activeStorePlan(info: CustomerInfo): Exclude<PlanId, 'free'> | null {
  const labels: string[] = [...info.activeSubscriptions];
  for (const entitlement of Object.values(info.entitlements?.active ?? {})) {
    labels.push(entitlement.productIdentifier, entitlement.identifier);
    if (entitlement.productPlanIdentifier) labels.push(entitlement.productPlanIdentifier);
    if (entitlement.productPlanIdentifier) labels.push(`${entitlement.productIdentifier} ${entitlement.productPlanIdentifier}`);
  }
  for (const subscription of Object.values(info.subscriptionsByProductIdentifier ?? {})) {
    if (!subscription.isActive) continue;
    labels.push(subscription.productIdentifier);
    if (subscription.displayName) labels.push(subscription.displayName);
    if (subscription.productPlanIdentifier) {
      labels.push(subscription.productPlanIdentifier);
      labels.push(`${subscription.productIdentifier} ${subscription.productPlanIdentifier}`);
    }
  }
  const found = new Set(labels.map(planFromLabel).filter((plan): plan is Exclude<PlanId, 'free'> => plan !== null));
  return STORE_PLANS.find((row) => found.has(row.plan))?.plan ?? null;
}

function applyCustomerInfo(info: CustomerInfo): void {
  const storePlan = activeStorePlan(info);
  const current = readPlan();
  if (storePlan) {
    if (current !== storePlan) selectPlan(storePlan);
    return;
  }
  if (current !== 'free') selectPlan('free');
}

function cancelled(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { userCancelled?: boolean; code?: unknown };
  return record.userCancelled === true || record.code === 1 || record.code === '1';
}

async function ensureConfigured(appUserId: string | null): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  const apiKey = publicKey();
  if (!apiKey) {
    console.error('[RevenueCat] yapılandırma hatası: public API anahtarı yok');
    return false;
  }
  if (!configured) {
    await Purchases.configure({ apiKey, appUserID: appUserId });
    configured = true;
    signedInId = appUserId;
  } else if (appUserId && appUserId !== signedInId) {
    await Purchases.logIn({ appUserID: appUserId });
    signedInId = appUserId;
  } else if (!appUserId && signedInId) {
    await Purchases.logOut();
    signedInId = null;
  }
  if (!listening) {
    await Purchases.addCustomerInfoUpdateListener((info) => applyCustomerInfo(info));
    listening = true;
  }
  return true;
}

export async function startSubscriptions(appUserId: string | null): Promise<void> {
  try {
    if (!(await ensureConfigured(appUserId))) return;
    const { customerInfo } = await Purchases.getCustomerInfo();
    applyCustomerInfo(customerInfo);
  } catch (error) {
    console.error('[RevenueCat] abonelik durumu okunamadı', error);
  }
}

function packageFor(packages: PurchasesPackage[], plan: Exclude<PlanId, 'free'>): PurchasesPackage | null {
  const names = STORE_PLANS.find((row) => row.plan === plan)?.names ?? [];
  return packages.find((item) => named(item.identifier, names) || named(item.product.identifier, names)) ?? null;
}

export async function purchaseSubscription(plan: Exclude<PlanId, 'free'>): Promise<PurchaseResult> {
  try {
    if (!(await ensureConfigured(signedInId))) return 'unavailable';
    const offerings = await Purchases.getOfferings();
    const packages = [
      ...(offerings.current?.availablePackages ?? []),
      ...Object.values(offerings.all).flatMap((offering) => offering.availablePackages),
    ];
    const selected = packageFor(packages, plan);
    if (!selected) {
      console.error('[RevenueCat] yapılandırma hatası: abonelik paketi bulunamadı', plan);
      return 'unavailable';
    }
    const { customerInfo } = await Purchases.purchasePackage({ aPackage: selected });
    applyCustomerInfo(customerInfo);
    return 'ok';
  } catch (error) {
    if (cancelled(error)) return 'cancelled';
    console.error('[RevenueCat] satın alma başarısız', error);
    return 'failed';
  }
}

export async function restoreSubscriptions(): Promise<PurchaseResult> {
  try {
    if (!(await ensureConfigured(signedInId))) return 'unavailable';
    const { customerInfo } = await Purchases.restorePurchases();
    applyCustomerInfo(customerInfo);
    return 'ok';
  } catch (error) {
    console.error('[RevenueCat] satın almalar geri yüklenemedi', error);
    return 'failed';
  }
}

export function subscriptionPlan(plan: PlanId): plan is Exclude<PlanId, 'free'> {
  return plan !== 'free';
}
