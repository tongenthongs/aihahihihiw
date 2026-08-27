const fs = require('fs');

let content = fs.readFileSync('src/components/common/WebPushNotificationBanner.tsx', 'utf8');

content = content.replace(
  /export const WebPushNotificationBanner: React\.FC = \(\) => \{/,
  `import { useAppContext } from '../../context/AppContext';
import { db, messaging } from '../../lib/firebase';
import { doc, updateDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import { getToken } from 'firebase/messaging';

export const WebPushNotificationBanner: React.FC = () => {
  const { currentUser } = useAppContext();`
);

content = content.replace(
  /const handleRequestPermission = async \(\) => \{[\s\S]*?const handleDismiss = \(\) => \{/,
  `const handleRequestPermission = async () => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      alert('Browser Anda tidak mendukung Web Push Notifications atau Service Worker.');
      return;
    }
    try {
      // 1. Register Service Worker first for background pushes
      const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      await navigator.serviceWorker.ready;

      // 2. Request permission using Explicit User Gesture
      const result = await Notification.requestPermission();
      setPermissionStatus(result);
      setShowBanner(false);

      try {
        sessionStorage.setItem('push_banner_dismissed', 'true');
      } catch (e) {}

      if (result === 'granted') {
        // 3. Get FCM Token
        if (messaging && currentUser?.uid) {
          try {
            // NOTE: In production, you'd want to configure a proper VAPID key via env vars.
            // Using a standard public VAPID key for Firebase (if available), or default push manager.
            const currentToken = await getToken(messaging, { 
              serviceWorkerRegistration: registration,
              vapidKey: import.meta.env.VITE_VAPID_PUBLIC_KEY || undefined 
            });

            if (currentToken) {
              const userRef = doc(db, 'users', currentUser.uid);
              await updateDoc(userRef, {
                fcmTokens: arrayUnion(currentToken),
                notificationEnabled: true,
                lastTokenUpdate: serverTimestamp()
              });
              
              new Notification('Entong Store 🚀', {
                body: 'Notifikasi berhasil diaktifkan! Pembaruan pesanan dan chat akan langsung masuk ke HP kamu.',
                icon: '/favicon.ico'
              });
            } else {
               console.warn("FCM token could not be generated.");
            }
          } catch (tokenErr) {
            console.error('Error getting FCM token:', tokenErr);
          }
        } else {
           new Notification('Entong Store 🚀', {
              body: 'Izin Notifikasi berhasil diberikan. Silakan login untuk menerima pemberitahuan.',
              icon: '/favicon.ico'
           });
        }
      } else {
        alert('Izin notifikasi ditolak. Anda dapat mengaktifkannya kapan saja melalui pengaturan browser Anda.');
      }
    } catch (err) {
      console.error('Error requesting notification permission:', err);
    }
  };

  // Safari iOS Specific Detection
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
  const isStandalone = ('standalone' in window.navigator) && (window.navigator as any).standalone;
  const showIOSGuide = isIOS && !isStandalone;

  const handleDismiss = () => {`
);

content = content.replace(
  /<p className="text-\[11px\] text-slate-300 mt-1 leading-snug">\s*Dapatkan pemberitahuan langsung di HP\/PC saat pesanan Joko\/Gift Anda selesai atau ada pesan dari admin.\s*<\/p>/,
  `<p className="text-[11px] text-slate-300 mt-1 leading-snug">
            Dapatkan pemberitahuan langsung di HP/PC saat pesanan Joko/Gift Anda selesai atau ada pesan dari admin.
          </p>
          {showIOSGuide && (
            <div className="mt-2 p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-[10px] text-amber-200">
              <strong className="block mb-0.5">Khusus iPhone/iPad:</strong>
              Ketuk ikon Share (Bagikan) di Safari lalu pilih 'Add to Home Screen' untuk mengaktifkan notifikasi.
            </div>
          )}`
);

fs.writeFileSync('src/components/common/WebPushNotificationBanner.tsx', content);
