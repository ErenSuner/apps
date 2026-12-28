// Sayfa ve kart listesi her zaman önce ağdan gelir: eski sürüm takılı kalmaz.
// Adı içeriğe bağlı dosyalar ve görseller önbellekten açılır: inen kartlar çevrimdışı okunur.
const KABUK = 'kabuk-v1';
const GORSEL = 'gorsel-v1';
const EN_COK_GORSEL = 400;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(KABUK).then((c) => c.addAll(['./', './kartlar/kartlar.json'])));
});
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const ad of await caches.keys()) if (ad.startsWith('kabuk-') && ad !== KABUK) await caches.delete(ad);
      await self.clients.claim();
    })(),
  ),
);

async function agOnce(istek) {
  const onbellek = await caches.open(KABUK);
  try {
    const y = await fetch(istek, { cache: 'no-cache' });
    if (y.ok) onbellek.put(istek, y.clone());
    return y;
  } catch (hata) {
    const eski = (await onbellek.match(istek, { ignoreSearch: true })) ?? (istek.mode === 'navigate' && (await onbellek.match('./')));
    if (eski) return eski;
    throw hata;
  }
}
async function onbellekOnce(istek, ad) {
  const onbellek = await caches.open(ad);
  const eski = await onbellek.match(istek);
  if (eski) return eski;
  const y = await fetch(istek);
  if (y.ok) {
    await onbellek.put(istek, y.clone());
    if (ad === GORSEL) {
      const hepsi = await onbellek.keys();
      if (hepsi.length > EN_COK_GORSEL) await onbellek.delete(hepsi[0]);
    }
  }
  return y;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  if (e.request.destination === 'image') e.respondWith(onbellekOnce(e.request, GORSEL));
  else if (u.pathname.includes('/assets/')) e.respondWith(onbellekOnce(e.request, KABUK));
  else e.respondWith(agOnce(e.request));
});
