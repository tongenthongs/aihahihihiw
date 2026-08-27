importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDmCGJvGPPh6SfpnW-S9xo-rkATNPpA1wY",
  authDomain: "gen-lang-client-0399652335.firebaseapp.com",
  projectId: "gen-lang-client-0399652335",
  messagingSenderId: "1090742753810",
  appId: "1:1090742753810:web:15f5933a6e6bb1d2a456cb",
  storageBucket: "gen-lang-client-0399652335.firebasestorage.app"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  const notificationTitle = payload.notification?.title || payload.data?.title || "Entong Store";
  let bodyText = payload.notification?.body || payload.data?.body || "Ada pesan baru untuk Anda!";
  
  if (bodyText.length > 100) {
    bodyText = bodyText.substring(0, 97) + '...';
  }

  const chatId = payload.data?.chatId || '';
  const url = payload.data?.url || '/chat';

  const notificationOptions = {
    body: bodyText,
    icon: "/logo192.png",
    badge: "/logo192.png",
    vibrate: [200, 100, 200],
    tag: chatId ? `chat-${chatId}` : 'general-notification',
    renotify: true,
    data: { url: url, chatId: chatId }
  };

  // Only show if clients are not visible/focused
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
    let isFocused = false;
    for (let i = 0; i < windowClients.length; i++) {
      if (windowClients[i].visibilityState === 'visible') {
        isFocused = true;
        break;
      }
    }
    if (!isFocused) {
      self.registration.showNotification(notificationTitle, notificationOptions);
    } else {
      console.log('App is in foreground. Skipping push notification.');
    }
  });
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/chat';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
