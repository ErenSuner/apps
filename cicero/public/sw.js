// Sayfa ve kart listesi önce ağdan gelir: eski sürüm takılı kalmaz. Ağ yoksa ya da çok yavaşsa telefondaki kopya açılır.
// Adı içeriğe bağlı dosyalar ve görseller önbellekten açılır: inen kartlar internetsiz okunur.
const KABUK = 'kabuk-v2';
const GORSEL = 'gorsel-v1';
const EN_COK_GORSEL = 600;
const BEKLE_MS = 2500;

const parcalar = (metin, taban) => [...metin.matchAll(/[\w./-]*assets\/[\w.-]+|url\(["']?([^"')]+)/g)]
  .map((m) => m[1] ?? m[0]).filter((y) => !y.startsWith('data:')).map((y) => new URL(y, taban).href);

/** Yeni sürümün bütün dosyaları inmeden sayfanın kendisi değişmez; yarım inen sürüm internetsiz açılışı bozamaz. */
async function sayfayiSakla(yanit) {
  const c = await caches.open(KABUK);
  const taban = self.registration.scope;
  const html = await yanit.clone().text();
  const gerekli = new Set(parcalar(html, taban));
  for (const y of [...gerekli]) {
    if (!(await c.match(y))) await c.add(y);
    // Yazı tipleri CSS içinden gelir. Yalnız Türkçe metnin kullandıkları iner.
    if (y.endsWith('.css'))
      for (const z of parcalar(await (await c.match(y)).text(), y))
        if (/latin/.test(z) && /\.woff2$/.test(z)) {
          gerekli.add(z);
          if (!(await c.match(z))) await c.add(z);
        }
  }
  await c.put('./', yanit.clone());
  for (const k of await c.keys()) if (k.url.includes('/assets/') && !gerekli.has(k.url)) await c.delete(k);
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    (async () => {
      const c = await caches.open(KABUK);
      await c.addAll(['./kartlar/kartlar.json', './manifest.webmanifest', './simge-192.png'].map((y) => new Request(y, { cache: 'no-cache' })));
      await sayfayiSakla(await fetch('./', { cache: 'no-cache' }));
    })(),
  );
});
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const ad of await caches.keys()) if (ad.startsWith('kabuk-') && ad !== KABUK) await caches.delete(ad);
      await self.clients.claim();
    })(),
  ),
);

async function agOnce(e) {
  const c = await caches.open(KABUK);
  const sayfa = e.request.mode === 'navigate';
  const eski = () => c.match(sayfa ? './' : e.request, { ignoreSearch: true, ignoreVary: true });
  const ag = fetch(e.request, { cache: 'no-cache' }).then((y) => {
    if (y.ok) e.waitUntil((sayfa ? sayfayiSakla(y.clone()) : c.put(e.request, y.clone())).catch(() => {}));
    return y;
  });
  // Yavaş kalan istek arkada sürer, sonucu bir sonraki açılışa yarar.
  e.waitUntil(ag.catch(() => {}));
  const gecikti = new Promise((r) => setTimeout(r, BEKLE_MS));
  const y = await Promise.race([ag, gecikti]).catch(() => undefined);
  if (y?.ok) return y;
  return (await eski()) ?? y ?? ag;
}
async function onbellekOnce(istek, ad, disari = false) {
  const c = await caches.open(ad);
  const eski = await c.match(istek, { ignoreVary: true });
  if (eski) return eski;
  // Başka sitedeki görsel saklanabilsin diye açık izinle istenir; olmazsa saklanmadan gösterilir.
  const y = disari ? await fetch(istek.url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(istek)) : await fetch(istek);
  if (y.ok) {
    await c.put(istek, y.clone());
    if (ad === GORSEL) {
      const hepsi = await c.keys();
      if (hepsi.length > EN_COK_GORSEL) await c.delete(hepsi[0]);
    }
  }
  return y;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'upload.wikimedia.org') return e.respondWith(onbellekOnce(e.request, GORSEL, true));
  if (u.hostname.endsWith('.supabase.co') && /^\/rest\/v1\/(seriler|diziler)$/.test(u.pathname))
    return e.respondWith(e.request.cache === 'force-cache' ? caches.match(e.request, { cacheName: KABUK, ignoreVary: true }).then((y) => y ?? agOnce(e)) : agOnce(e));
  if (!u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.includes('/kartlar/gorsel/')) e.respondWith(onbellekOnce(e.request, GORSEL));
  else if (u.pathname.includes('/assets/')) e.respondWith(onbellekOnce(e.request, KABUK));
  else e.respondWith(agOnce(e));
});
