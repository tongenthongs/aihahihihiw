import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import './index.css';

// 1. AUTO-RECOVERY CHUNK LOAD & STALE DYNAMIC IMPORT HANDLER
if (typeof window !== 'undefined') {
  const handleChunkError = (errorOrEvent: any) => {
    const message = (
      errorOrEvent?.message ||
      errorOrEvent?.reason?.message ||
      errorOrEvent?.reason ||
      ''
    ).toString();

    const isChunkError =
      /Failed to fetch dynamically imported module/i.test(message) ||
      /Loading chunk .* failed/i.test(message) ||
      /ChunkLoadError/i.test(message) ||
      /Importing a module script failed/i.test(message) ||
      /error loading dynamically imported module/i.test(message) ||
      /Unable to preload CSS/i.test(message) ||
      /dynamically imported module/i.test(message);

    if (isChunkError) {
      console.warn('⚠️ [Auto-Recovery] Stale bundle / ChunkLoadError detected:', message);
      let reloaded = null;
      let now = Date.now();
      let lastReload = 0;
      try {
        reloaded = sessionStorage.getItem('chunk_failed_reloaded') || sessionStorage.getItem('chunk_reload');
        lastReload = Number(reloaded || '0');
      } catch (e) {}
      
      if (!reloaded || now - lastReload > 10000) {
        try {
          sessionStorage.setItem('chunk_failed_reloaded', now.toString());
          sessionStorage.setItem('chunk_reload', now.toString());
        } catch (e) {}
        if (typeof caches !== 'undefined') {
          caches.keys().then((names) => {
            return Promise.all(names.map((name) => caches.delete(name)));
          }).finally(() => {
            window.location.reload();
          });
        } else {
          window.location.reload();
        }
      }
    }
  };

  window.addEventListener('error', handleChunkError);
  window.addEventListener('unhandledrejection', handleChunkError);

  // 2. UNREGISTER ALL LEGACY SERVICE WORKERS & CLEAR STALE BROWSER CACHES
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister().catch(() => {});
      }
    }).catch(() => {});
  }

  if (typeof caches !== 'undefined') {
    caches.keys().then((names) => {
      for (const name of names) {
        caches.delete(name).catch(() => {});
      }
    }).catch(() => {});
  }
}

// 3. RENDER REACT MAIN ROOT INSTANTLY (Non-blocking & Crash-Proof)
const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
}

