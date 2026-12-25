// Legt das ganze Spiel auf dem Gerät ab, damit es auch offline startet.
// Bei jeder Änderung am Spiel VERSION erhöhen, sonst bleibt die alte Fassung im Speicher.
const VERSION = 'nachlicht-2';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/audio.js', 'js/cloud.js', 'js/cloud-config.js', 'js/data.js', 'js/game.js', 'js/nature.js', 'js/post.js', 'js/props.js', 'js/shade.js', 'js/world.js', 'vendor/three.module.min.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nachlicht-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const font = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(e.request.url);
  if (!font && !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r;
  }));
});
