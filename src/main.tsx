import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Self-heal stale Service Worker / cached HTML referencing an outdated CSS hash
if (typeof window !== 'undefined') {
  const recoverStaleAssets = async () => {
    try {
      const key = 'itachi_css_heal_v1';
      if (sessionStorage.getItem(key) === '1') return;
      sessionStorage.setItem(key, '1');
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }
      const url = new URL(window.location.href);
      url.searchParams.set('v', String(Date.now()));
      window.location.replace(url.toString());
    } catch {
      // ignore
    }
  };

  window.addEventListener(
    'error',
    (e) => {
      const target = e.target as HTMLLinkElement | HTMLScriptElement | null;
      if (target && target.tagName === 'LINK' && (target as HTMLLinkElement).rel === 'stylesheet') {
        recoverStaleAssets();
      }
    },
    true
  );

  window.setTimeout(() => {
    const bodyBg = window.getComputedStyle(document.body).backgroundColor;
    const probe = document.createElement('div');
    probe.className = 'hidden';
    document.body.appendChild(probe);
    const tailwindLoaded = window.getComputedStyle(probe).display === 'none';
    document.body.removeChild(probe);
    if (!tailwindLoaded && bodyBg !== 'invalid') {
      recoverStaleAssets();
    }
  }, 1200);
}

createRoot(document.getElementById('root')!).render(<App />);
