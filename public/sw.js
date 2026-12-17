// Service worker do Escuta: deixa o app abrir sem internet (no exterior, com roaming caro).
// - Páginas: tenta a rede primeiro; sem rede, abre a última versão salva.
// - Arquivos com hash do build (/assets/...): guardados para sempre, pois nunca mudam.
// - /api/*: nunca guardado aqui. A cotação já tem cópia própria no aparelho (localStorage),
//   e o assistente precisa de internet de qualquer jeito.
const VERSAO = 'escuta-v2';
const CASCA = ['/', '/en/', '/manifest.webmanifest', '/en/manifest.webmanifest', '/favicon.svg', '/icones/icone-192.png'];

// Cada idioma tem a sua página (/ e /en/): a cópia offline é guardada separada.
const paginaDe = (caminho) => (/^\/en(\/|$)/.test(caminho) ? '/en/' : '/');

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSAO).then((cache) => cache.addAll(CASCA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// A página manda a lista do que já carregou antes do service worker existir (primeira visita).
self.addEventListener('message', (evento) => {
  if (evento.data?.tipo !== 'guardar' || !Array.isArray(evento.data.urls)) return;
  const urls = evento.data.urls.filter((u) => {
    try {
      const url = new URL(u);
      return url.origin === self.location.origin && !url.pathname.startsWith('/api/');
    } catch {
      return false;
    }
  });
  evento.waitUntil(caches.open(VERSAO).then((cache) => Promise.all(urls.map((u) => cache.add(u).catch(() => {})))));
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    const pagina = paginaDe(url.pathname);
    evento.respondWith(
      fetch(request)
        .then((resposta) => {
          if (resposta.ok) {
            const copia = resposta.clone();
            caches.open(VERSAO).then((cache) => cache.put(pagina, copia));
          }
          return resposta;
        })
        .catch(() => caches.match(pagina, { ignoreVary: true }))
    );
    return;
  }

  evento.respondWith(
    caches.match(request, { ignoreVary: true }).then(
      (salvo) =>
        salvo ||
        fetch(request).then((resposta) => {
          if (resposta.ok && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icones/'))) {
            const copia = resposta.clone();
            caches.open(VERSAO).then((cache) => cache.put(request, copia));
          }
          return resposta;
        })
    )
  );
});
