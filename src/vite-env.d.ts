/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string;
  readonly VITE_FIREBASE_APP_ID: string;
  readonly VITE_FIREBASE_VAPID_KEY: string;
  readonly VITE_EMAILJS_SERVICE_ID: string;
  readonly VITE_EMAILJS_TEMPLATE_ID: string;
  readonly VITE_EMAILJS_PUBLIC_KEY: string;
  readonly VITE_ADMOB_BANNER_ID: string;
  readonly VITE_ADMOB_INTERSTITIAL_ID: string;
  readonly VITE_ADMOB_APP_ID: string;
  readonly VITE_ADMOB_IOS_APP_ID: string;
  readonly VITE_ADMOB_IOS_BANNER_ID: string;
  readonly VITE_ADMOB_IOS_INTERSTITIAL_ID: string;
  readonly VITE_REVENUECAT_API_KEY: string;
  readonly VITE_REVENUECAT_ANDROID_API_KEY: string;
  readonly VITE_REVENUECAT_IOS_API_KEY: string;
}
