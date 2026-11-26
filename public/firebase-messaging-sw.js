/* global firebase */
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => 'focus' in client);
      if (existing) return existing.focus();
      return self.clients.openWindow('/');
    }),
  );
});

function showNotice(title, body) {
  return self.registration.showNotification(title || 'Nomiss', {
    body: body || '',
    icon: '/vite.svg',
    badge: '/vite.svg',
    data: { url: '/' },
  });
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'product-notice') return;
  event.waitUntil(showNotice(data.title, data.body));
});

fetch('/firebase-messaging-config.json')
  .then((response) => (response.ok ? response.json() : null))
  .then((config) => {
    if (!config || !config.apiKey || !config.projectId || !config.messagingSenderId || !config.appId) return;
    firebase.initializeApp(config);
    const messaging = firebase.messaging();
    messaging.onBackgroundMessage((payload) => {
      if (payload.notification) return undefined;
      const title = payload.data?.title || 'Nomiss';
      const body = payload.data?.body || '';
      return showNotice(title, body);
    });
  })
  .catch(() => undefined);
