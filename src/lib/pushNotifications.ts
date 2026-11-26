import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { getDeviceId, readEmployeeName } from '@/lib/activity';

export type ProductNoticeAction = 'added' | 'removed' | 'changed';

export interface ProductNotice {
  action: ProductNoticeAction;
  name: string;
  actor: string;
}

interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const CHANNEL = 'nomiss-push';
let pushScopeSecret: string | null = null;

function envValue(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

export function firebaseWebConfig(): FirebaseWebConfig | null {
  const config = {
    apiKey: envValue('VITE_FIREBASE_API_KEY'),
    authDomain: envValue('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: envValue('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: envValue('VITE_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: envValue('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: envValue('VITE_FIREBASE_APP_ID'),
  };
  if (!config.apiKey || !config.projectId || !config.messagingSenderId || !config.appId) return null;
  return config;
}

function noticeText(notice: ProductNotice): { title: string; body: string } {
  const title = notice.action === 'added' ? 'Yeni ürün' : notice.action === 'removed' ? 'Ürün silindi' : 'Ürün güncellendi';
  return { title, body: `${notice.actor}: ${notice.name}` };
}

async function showOnThisDevice(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const registration = await navigator.serviceWorker?.getRegistration('/');
  if (registration) {
    await registration.showNotification(title, { body, icon: '/vite.svg', data: { url: '/' } });
    return;
  }
  new Notification(title, { body, icon: '/vite.svg' });
}

export function notifyProductChange(notice: ProductNotice) {
  const text = noticeText(notice);
  const message = { ...text, senderId: getDeviceId(), type: 'product-notice' as const };
  try {
    const channel = new BroadcastChannel(CHANNEL);
    channel.postMessage(message);
    channel.close();
  } catch {
    // This browser has no BroadcastChannel. Other open tabs stay quiet.
  }
  void publishRemoteNotice(message);
}

async function cloudCall<T>(name: string, payload: object): Promise<T | null> {
  const config = firebaseWebConfig();
  if (!config) return null;
  const { getApps, initializeApp } = await import('firebase/app');
  const { getFunctions, httpsCallable } = await import('firebase/functions');
  const app = getApps()[0] ?? initializeApp(config);
  const functions = getFunctions(app, 'us-central1');
  const result = await httpsCallable<object, T>(functions, name)(payload);
  return result.data;
}

function registrationTarget(scopeSecret: string | null): { accessKey?: string; ownerKey?: string; requestId?: string } {
  try {
    const requestId = localStorage.getItem('nomiss:join-request') || '';
    if (!scopeSecret) return requestId ? { requestId } : {};
    const db = JSON.parse(localStorage.getItem('nomiss:local-db') || '{}') as {
      workspaces?: Array<{ id?: string; invite_token?: string; owner_id?: string }>;
    };
    const session = JSON.parse(localStorage.getItem('nomiss:local-session') || '{}') as { user?: { id?: string } };
    const workspace = db.workspaces?.find((row) => row.invite_token === scopeSecret);
    const keys = JSON.parse(localStorage.getItem('nomiss:owner-cloud-keys') || '{}') as Record<string, string>;
    const ownerKey = workspace?.id ? keys[workspace.id] : '';
    if (ownerKey && workspace?.owner_id && workspace.owner_id === session.user?.id) {
      return { accessKey: scopeSecret, ownerKey };
    }
    return { accessKey: scopeSecret };
  } catch {
    return scopeSecret ? { accessKey: scopeSecret } : {};
  }
}

async function registerDeviceToken(scopeSecret: string | null, token: string) {
  const target = registrationTarget(scopeSecret);
  if (!target.accessKey && !target.requestId) return;
  await cloudCall('registerPushDevice', {
    token,
    deviceId: getDeviceId(),
    name: readEmployeeName().trim() || 'Çalışan',
    ...target,
  });
}

async function publishRemoteNotice(message: { title: string; body: string; senderId: string }) {
  if (!pushScopeSecret) return;
  try {
    await cloudCall('announceWorkspace', {
      accessKey: pushScopeSecret,
      title: message.title.slice(0, 79),
      body: message.body.slice(0, 239),
      senderId: message.senderId.slice(0, 79),
    });
  } catch {
    // The tray notification is skipped when the device is offline.
  }
}

async function registerWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  } catch {
    return null;
  }
}

async function listenForMessages(registration: ServiceWorkerRegistration) {
  const config = firebaseWebConfig();
  const vapidKey = envValue('VITE_FIREBASE_VAPID_KEY');
  if (!config || !vapidKey) return;
  const { isSupported, getMessaging, getToken, onMessage } = await import('firebase/messaging');
  if (!(await isSupported())) return;
  const { getApps, initializeApp } = await import('firebase/app');
  const app = getApps()[0] ?? initializeApp(config);
  const messaging = getMessaging(app);
  onMessage(messaging, (payload) => {
    const title = payload.notification?.title || payload.data?.title || 'Nomiss';
    const body = payload.notification?.body || payload.data?.body || '';
    if (payload.data?.senderId === getDeviceId()) return;
    void showOnThisDevice(title, body);
  });
  const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
  if (token) await registerDeviceToken(pushScopeSecret, token);
}

let nativePushToken: string | null = null;
let nativePushStarted = false;

async function enableNativePush(): Promise<(() => void) | undefined> {
  const { PushNotifications } = await import('@capacitor/push-notifications');
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  if (nativePushToken) await registerDeviceToken(pushScopeSecret, nativePushToken);
  if (nativePushStarted) return undefined;
  let permission = await PushNotifications.checkPermissions();
  if (permission.receive === 'prompt') permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') return undefined;
  nativePushStarted = true;
  await LocalNotifications.requestPermissions();
  await PushNotifications.register();
  const registered = await PushNotifications.addListener('registration', (event) => {
    nativePushToken = event.value;
    void registerDeviceToken(pushScopeSecret, event.value);
  });
  const received = await PushNotifications.addListener('pushNotificationReceived', (notification) => {
    const title = notification.title || notification.data?.title || 'Nomiss';
    const body = notification.body || notification.data?.body || '';
    void LocalNotifications.schedule({
      notifications: [{
        id: Date.now() % 2147483647,
        title,
        body,
        smallIcon: 'ic_stat_nomiss',
        iconColor: '#38BDF8',
      }],
    });
  });
  return () => {
    void registered.remove();
    void received.remove();
  };
}

function watchOtherTabs() {
  if (typeof BroadcastChannel === 'undefined') return () => undefined;
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (event) => {
    const data = event.data as { title?: string; body?: string; senderId?: string } | null;
    if (!data?.title || data.senderId === getDeviceId()) return;
    void showOnThisDevice(data.title, data.body || '');
  };
  return () => channel.close();
}

async function enablePush() {
  if (!('Notification' in window)) return;
  const registration = await registerWorker();
  if (!registration) return;
  if (Notification.permission === 'default') {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;
  }
  if (Notification.permission !== 'granted') return;
  await listenForMessages(registration);
}

export function usePushNotifications(scopeSecret: string | null) {
  useEffect(() => {
    pushScopeSecret = scopeSecret && scopeSecret.trim() ? scopeSecret.trim() : null;
    const stopTabs = watchOtherTabs();
    let asked = false;
    const ask = () => {
      if (asked && typeof Notification !== 'undefined' && Notification.permission !== 'granted' && !Capacitor.isNativePlatform()) return;
      asked = true;
      if (Capacitor.isNativePlatform()) {
        void enableNativePush();
        return;
      }
      void enablePush();
    };
    const refresh = () => ask();
    window.addEventListener('nomiss-push-refresh', refresh);
    if (Capacitor.isNativePlatform() || (typeof Notification !== 'undefined' && Notification.permission === 'granted')) ask();
    else window.addEventListener('pointerdown', ask, { once: true });
    return () => {
      stopTabs();
      window.removeEventListener('pointerdown', ask);
      window.removeEventListener('nomiss-push-refresh', refresh);
    };
  }, [scopeSecret]);
}

export function currentNoticeActor(): string {
  return readEmployeeName().trim() || 'Kullanıcı';
}
