import uygulama from '../uygulama.json';

export type Gorunum = 'sistem' | 'light' | 'dark';
const ANAHTAR = 'cicero.gorunum';
const koyuMu = matchMedia('(prefers-color-scheme: dark)');
let karartma = false;

export function gorunum(): Gorunum {
  try {
    const g = localStorage.getItem(ANAHTAR);
    return g === 'light' || g === 'dark' ? g : 'sistem';
  } catch {
    return 'sistem';
  }
}

/** Telefonun üst şeridi her zaman ekranın kendi zemin renginde olsun. */
function seritRengi() {
  const g = document.documentElement.dataset.theme ?? (koyuMu.matches ? 'dark' : 'light');
  const renk = karartma ? '#000000' : g === 'dark' ? uygulama.zeminKoyu : uygulama.zeminAcik;
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.setAttribute('content', renk);
}
export function seridiKarart(evet: boolean) {
  karartma = evet;
  seritRengi();
}
export function gorunumSec(g: Gorunum) {
  if (g === 'sistem') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = g;
  try {
    if (g === 'sistem') localStorage.removeItem(ANAHTAR);
    else localStorage.setItem(ANAHTAR, g);
  } catch {
    /* kapalı depo: yalnız bu açılışta geçerli */
  }
  seritRengi();
}
export type YaziBoyu = 'kucuk' | 'normal' | 'buyuk';
const OLCEK: Record<YaziBoyu, string> = { kucuk: '0.92', normal: '1', buyuk: '1.16' };
const BOY = 'cicero.yazi';
export function yaziBoyu(): YaziBoyu {
  try {
    const b = localStorage.getItem(BOY);
    return b === 'kucuk' || b === 'buyuk' ? b : 'normal';
  } catch {
    return 'normal';
  }
}
export function yaziBoyuSec(b: YaziBoyu) {
  document.documentElement.style.setProperty('--olcek', OLCEK[b]);
  try {
    if (b === 'normal') localStorage.removeItem(BOY);
    else localStorage.setItem(BOY, b);
  } catch {
    /* kapalı depo: yalnız bu açılışta geçerli */
  }
}
export function gorunumBaslat() {
  document.documentElement.style.setProperty('--olcek', OLCEK[yaziBoyu()]);
  const g = gorunum();
  if (g !== 'sistem') document.documentElement.dataset.theme = g;
  koyuMu.addEventListener('change', seritRengi);
  seritRengi();
}
