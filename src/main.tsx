import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/urbanist';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// App instalável e offline: só em produção, para o service worker não guardar arquivos do modo dev.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', async () => {
    try {
      const registro = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      // Na primeira visita, o que já carregou veio antes do service worker: manda guardar também.
      const urls = performance.getEntriesByType('resource').map((r) => r.name);
      (registro.active ?? navigator.serviceWorker.controller)?.postMessage({ tipo: 'guardar', urls: [location.origin + location.pathname, ...urls] });
    } catch {
      // Sem service worker o app funciona igual, só não abre offline.
    }
  });
}
