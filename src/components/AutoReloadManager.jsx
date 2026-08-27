import { useEffect } from 'react';
import { safeGetItem, safeSetItem } from '../utils/safeStorage';

export const AutoReloadManager = () => {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let lastETag = safeGetItem('app_etag_version', '');

    const checkDeployment = async () => {
      try {
        const res = await fetch(`/?_cb=${Date.now()}`, {
          method: 'HEAD',
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache'
          }
        });

        const currentETag = res.headers.get('etag') || res.headers.get('last-modified') || res.headers.get('x-vercel-id');

        if (currentETag) {
          if (lastETag && lastETag !== currentETag) {
            console.log('🚀 Update baru terdeteksi! Membersihkan cache...');
            safeSetItem('app_etag_version', currentETag);

            if ('serviceWorker' in navigator) {
              const registrations = await navigator.serviceWorker.getRegistrations();
              for (let reg of registrations) {
                await reg.unregister();
              }
            }

            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map(k => caches.delete(k)));
            }

            window.location.reload();
          } else if (!lastETag) {
            safeSetItem('app_etag_version', currentETag);
          }
        }
      } catch (err) {
        // Silent error for offline/restricted environments
      }
    };

    const timeout = setTimeout(checkDeployment, 2000);
    const interval = setInterval(checkDeployment, 45000);

    const handleFocus = () => {
      checkDeployment();
    };
    window.addEventListener('focus', handleFocus);

    let lastChunkReloadTime = 0;
    const handleChunkError = (e) => {
      const msg = e?.message || '';
      if (
        msg.includes('Loading chunk') ||
        msg.includes('ChunkLoadError') ||
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Importing a module script failed')
      ) {
        const now = Date.now();
        if (now - lastChunkReloadTime > 15000) {
          lastChunkReloadTime = now;
          console.warn('⚠️ ChunkLoadError detected. Hard reloading app...');
          if ('caches' in window) {
            caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k)))).finally(() => {
              window.location.reload();
            });
          } else {
            window.location.reload();
          }
        }
      }
    };
    window.addEventListener('error', handleChunkError);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('error', handleChunkError);
    };
  }, []);

  return null;
};
