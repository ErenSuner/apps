/** Telefona kurulan sürümün işleri: ana ekrana ekleme, kendiliğinden yenilenme, görselleri önden indirme. */
import type { Oge } from './tipler';

type Istem = Event & { prompt(): Promise<unknown> };
let istem: Istem | undefined;

export const kurulabilir = () => !!istem;
export async function kur() {
  const i = istem;
  istem = undefined;
  await i?.prompt();
}

const SURE = 10 * 60 * 1000;
const YENILENDI = 'cicero.yenilendi';

/** Okumanın ortasında sayfa yeniden açılmaz; yeni sürüm bir sonraki açılışta zaten gelir. */
const okuyor = () => !!document.querySelector('.ortu') || (document.querySelector('main')?.scrollTop ?? 0) > 100;

/** Yayındaki sayfa başka bir sürümü gösteriyorsa bir kez yeniden açar. Kalınan kart zaten kayıtlıdır. */
async function surumeBak() {
  const benim = document.querySelector<HTMLScriptElement>('script[src*="assets/"]')?.src.split('/').pop();
  const y = await fetch('./', { cache: 'no-cache' });
  if (!y.ok || !benim) return;
  const yeni = (await y.text()).match(/assets\/([\w.-]+\.js)/)?.[1];
  if (!yeni || yeni === benim || okuyor() || sessionStorage.getItem(YENILENDI) === yeni) return;
  sessionStorage.setItem(YENILENDI, yeni);
  location.reload();
}

export function pwaBaslat() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    istem = e as Istem;
  });
  addEventListener('appinstalled', () => (istem = undefined));
  if ('serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
  void navigator.storage?.persist?.().catch(() => false);
  let gitti = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') gitti = Date.now();
    else if (Date.now() - gitti > SURE) surumeBak().catch(() => {});
  });
}

const ONDEN = 60;
/** Sıradaki kartların görsellerini teker teker telefona indirir. Veri tasarrufu açıksa dokunmaz. */
export async function ondenIndir(ogeler: Oge[], aktif: number, dur: AbortSignal) {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  for (const o of ogeler.slice(aktif, aktif + ONDEN)) {
    if (dur.aborted || !navigator.onLine) return;
    if (o.tip !== 'kart') continue;
    const y = await fetch(o.seri.cards[o.sira].image.file, { priority: 'low' } as RequestInit).catch(() => undefined);
    if (y?.status === 429) return; // Wikimedia yavaşlamamızı istedi, sonraki kartta yeniden denenir
    await y?.blob().catch(() => {});
  }
}
