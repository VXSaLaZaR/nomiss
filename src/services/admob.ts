import { Capacitor } from '@capacitor/core';
import { AdMob, BannerAdPluginEvents, BannerAdPosition, BannerAdSize, InterstitialAdPluginEvents } from '@capacitor-community/admob';
import { adsDisabled, bannerOnPage, interstitialEnabled, readPlan, subscribePlan } from '@/lib/plan';

let ready = false;
let bannerVisible = false;
let interstitialReady = false;
let starting: Promise<void> | null = null;
let watching = false;
let notedWeb = false;
let bannerAttempts = 0;

function premiumUser(): boolean {
  return adsDisabled(readPlan());
}

function bannerAllowed(): boolean {
  return bannerOnPage(readPlan(), bannerPage);
}

function transitionAdAllowed(): boolean {
  return interstitialEnabled(readPlan());
}

const TEST_PUBLISHER = 'ca-app-pub-3940256099942544';

function productionAdUnit(value: string | undefined): string {
  const id = (value ?? '').trim();
  if (!id.startsWith('ca-app-pub-') || id.startsWith(TEST_PUBLISHER)) return '';
  return id;
}

function configuredUnit(name: 'VITE_ADMOB_BANNER_ID' | 'VITE_ADMOB_INTERSTITIAL_ID' | 'VITE_ADMOB_IOS_BANNER_ID' | 'VITE_ADMOB_IOS_INTERSTITIAL_ID'): string {
  return productionAdUnit(import.meta.env[name]);
}

function bannerId(): string {
  return Capacitor.getPlatform() === 'ios' ? configuredUnit('VITE_ADMOB_IOS_BANNER_ID') : configuredUnit('VITE_ADMOB_BANNER_ID');
}

function interstitialId(): string {
  return Capacitor.getPlatform() === 'ios' ? configuredUnit('VITE_ADMOB_IOS_INTERSTITIAL_ID') : configuredUnit('VITE_ADMOB_INTERSTITIAL_ID');
}

function appIdSetting(): string {
  return Capacitor.getPlatform() === 'ios' ? 'VITE_ADMOB_IOS_APP_ID' : 'VITE_ADMOB_APP_ID';
}

function unitSuffix(id: string): string {
  const slash = id.lastIndexOf('/');
  return slash >= 0 ? id.slice(slash) : 'yok';
}

function publisherOf(id: string): string {
  return id.match(/ca-app-pub-(\d+)/)?.[1] ?? '';
}

const reportedConfig = new Set<string>();

function reportConfig(format: 'banner' | 'interstitial', detail: string): void {
  const key = `${format}:${detail}`;
  if (reportedConfig.has(key)) return;
  reportedConfig.add(key);
  console.error(`[AdMob] ${format} yapılandırma hatası: ${detail}`);
}

function describeAdError(error: unknown): { reason: string; code: number | null; message: string } {
  const record = error && typeof error === 'object' ? (error as { code?: unknown; message?: unknown }) : {};
  const message = typeof record.message === 'string' ? record.message : error instanceof Error ? error.message : '';
  const parsed = typeof record.code === 'number' ? record.code : typeof record.code === 'string' ? Number(record.code) : Number.NaN;
  const code = Number.isFinite(parsed) ? parsed : null;
  const lower = message.toLowerCase();
  const android = Capacitor.getPlatform() === 'android';
  let reason = 'bilinmeyen yükleme hatası';
  if (lower.includes('no fill') || lower.includes('no ad to show')) reason = 'No fill';
  else if (lower.includes('network')) reason = 'ağ hatası';
  else if (lower.includes('invalid') || lower.includes('ad unit') || lower.includes('format')) reason = 'yapılandırma hatası';
  else if (android && code === 3) reason = 'No fill';
  else if (android && code === 1) reason = 'yapılandırma hatası';
  else if (android && code === 2) reason = 'ağ hatası';
  else if (android && code === 0) reason = 'iç hata';
  else if (!android && code === 1) reason = 'No fill';
  else if (!android && code === 0) reason = 'yapılandırma hatası';
  else if (!android && code === 2) reason = 'ağ hatası';
  return { reason, code, message };
}

function reportAdFailure(format: 'banner' | 'interstitial' | 'başlatma' | 'onay', error: unknown, adId = ''): void {
  const detail = describeAdError(error);
  console.error(`[AdMob] ${format} yüklenemedi: ${detail.reason}`, {
    code: detail.code,
    message: detail.message,
    unit: unitSuffix(adId),
    platform: Capacitor.getPlatform(),
  });
}

function nativeAds(): boolean {
  return Capacitor.isNativePlatform();
}

async function prepareConsent(): Promise<void> {
  try {
    const info = await AdMob.requestConsentInfo();
    if (info.isConsentFormAvailable && !info.canRequestAds) {
      await AdMob.showConsentForm();
    }
  } catch (error) {
    reportAdFailure('onay', error);
  }
}

export async function initializeAdMob(): Promise<void> {
  if (!nativeAds() || ready) return;
  if (!starting) {
    starting = (async () => {
      await prepareConsent();
      await AdMob.initialize();
      ready = true;
    })().catch((error) => {
      starting = null;
      ready = false;
      reportAdFailure('başlatma', error);
    });
  }
  await starting;
}

export async function hideBannerAd(): Promise<void> {
  if (!nativeAds() || !bannerVisible) return;
  try {
    await AdMob.removeBanner();
  } catch (error) {
    reportAdFailure('banner', error, bannerId());
  } finally {
    bannerVisible = false;
  }
}

export async function showBannerAd(): Promise<void> {
  const adId = bannerId();
  if (!nativeAds() || !bannerAllowed()) {
    await hideBannerAd();
    return;
  }
  if (!adId) {
    reportConfig('banner', `${Capacitor.getPlatform() === 'ios' ? 'VITE_ADMOB_IOS_BANNER_ID' : 'VITE_ADMOB_BANNER_ID'} gerçek bir reklam birimi değil`);
    await hideBannerAd();
    return;
  }
  try {
    await initializeAdMob();
    if (!ready || !bannerAllowed()) return;
    await AdMob.showBanner({
      adId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: false,
    });
    bannerVisible = true;
    bannerAttempts = 0;
  } catch (error) {
    bannerVisible = false;
    reportAdFailure('banner', error, adId);
    if (bannerAttempts < 3) {
      bannerAttempts += 1;
      window.setTimeout(() => void showBannerAd(), 1500);
    }
  }
}

async function prepareInterstitialAd(): Promise<void> {
  const adId = interstitialId();
  if (!nativeAds() || !transitionAdAllowed() || interstitialReady) return;
  if (!adId) {
    reportConfig('interstitial', `${Capacitor.getPlatform() === 'ios' ? 'VITE_ADMOB_IOS_INTERSTITIAL_ID' : 'VITE_ADMOB_INTERSTITIAL_ID'} gerçek bir reklam birimi değil`);
    return;
  }
  await initializeAdMob();
  if (!ready) return;
  try {
    await AdMob.prepareInterstitial({ adId, isTesting: false });
    interstitialReady = true;
  } catch (error) {
    interstitialReady = false;
    reportAdFailure('interstitial', error, adId);
  }
}

export async function showInterstitialAd(): Promise<void> {
  if (!nativeAds() || !transitionAdAllowed()) return;
  try {
    if (!interstitialReady) await prepareInterstitialAd();
    if (!interstitialReady || !transitionAdAllowed()) return;
    interstitialReady = false;
    await AdMob.showInterstitial();
    void prepareInterstitialAd();
  } catch (error) {
    interstitialReady = false;
    reportAdFailure('interstitial', error, interstitialId());
  }
}

export function startAdMob(): void {
  if (!nativeAds()) {
    if (!notedWeb) {
      notedWeb = true;
      console.info('[AdMob] tarayıcıda reklam istenmez; birimler yalnızca Android ve iOS uygulamasında yüklenir');
    }
    return;
  }
  if (watching) return;
  watching = true;

  const bannerUnit = bannerId();
  const interstitialUnit = interstitialId();
  const appPublisher = publisherOf((import.meta.env[appIdSetting()] ?? '').trim());
  if (bannerUnit && interstitialUnit && publisherOf(bannerUnit) === publisherOf(interstitialUnit) && publisherOf(bannerUnit) === appPublisher) {
    console.info('[AdMob] gerçek birimler bağlı', { banner: unitSuffix(bannerUnit), interstitial: unitSuffix(interstitialUnit), testing: false });
  } else {
    reportConfig('banner', 'banner, geçişli reklam veya uygulama kimliği aynı yayıncıya bağlı değil');
  }

  void AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error) => {
    bannerVisible = false;
    reportAdFailure('banner', error, bannerId());
    if (bannerAttempts < 3) {
      bannerAttempts += 1;
      window.setTimeout(() => void showBannerAd(), 1500);
    }
  });

  void AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (error) => {
    interstitialReady = false;
    reportAdFailure('interstitial', error, interstitialId());
  });
  void AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, (error) => {
    interstitialReady = false;
    reportAdFailure('interstitial', error, interstitialId());
  });

  void AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
    bannerVisible = true;
    bannerAttempts = 0;
  });

  void import('@capacitor/app').then(({ App }) =>
    App.addListener('appStateChange', ({ isActive }) => {
      if (isActive && bannerVisible && bannerAllowed()) {
        void AdMob.resumeBanner().catch((error) => reportAdFailure('banner', error, bannerId()));
      }
    }),
  );

  subscribePlan(() => {
    setBannerPage(bannerPage);
  });

  void initializeAdMob().then(() => {
    if (!ready || !transitionAdAllowed()) return;
    void prepareInterstitialAd();
  });
}

let bannerPage = 0;

export function setBannerPage(index: number): void {
  bannerPage = index;
  if (!bannerAllowed()) {
    void hideBannerAd();
    return;
  }
  void showBannerAd();
}
