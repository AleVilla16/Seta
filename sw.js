// Service worker dell'app "I miei turni".
// - L'app si apre anche senza rete (copia salvata sul dispositivo).
// - Con la rete prende sempre l'ultima versione pubblicata su Vercel.
// - I dati da GitHub e la lettura delle foto (/api) non passano mai dalla cache.
const C = 'turni-v3';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  // Caratteri dell'app (Google Fonts): copia salvata, aggiornata in sottofondo.
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(C).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // File dell'app: prima la rete, poi la copia salvata.
  e.respondWith(
    fetch(req, { cache: 'no-store' }).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(req, c)); }
      return r;
    }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('/index.html').then(x => x || caches.match('/')) : undefined)))
  );
});
