import { birlestir } from '../akis';
import type { Durum, Tepki } from '../tipler';
import { YerelDepo } from './yerel';

/**
 * Okumalar telefonda durur. Sahibi kendi gizli Google Formunu bağladıysa bir özeti oraya da gider;
 * yeni kartlar buna göre yazılır. Formun adresi kodda yoktur, yalnız bağlantı linkiyle telefona kaydedilir:
 *     …/#al=<base64url JSON>   {f: form kimliği, a: alan numarası, d: önceki okumaların özeti}
 */
export type Ozet = Record<string, { o: string; t?: Record<string, string>; b?: string; q?: 0 | 1 }>;
type Bag = { f: string; a: string };

const BAG = 'cicero.bag.v1';
const GIDEN = 'cicero.giden.v1';
const HARF: Record<Tepki, string> = { sasirtti: 's', biliyordum: 'b', sikti: 'x' };
const TEPKI = Object.fromEntries(Object.entries(HARF).map(([t, h]) => [h, t])) as Record<string, Tepki>;

export function ozetle(durum: Durum): Ozet {
  const kisa = (id: string, kart: string) => kart.slice(id.length + 1);
  return Object.fromEntries(
    Object.entries(durum).filter(([, k]) => k.okunan.length).map(([id, k]) => {
      const t = Object.entries(k.tepki);
      return [id, {
        o: k.okunan.map((x) => kisa(id, x)).join(','),
        ...(t.length && { t: Object.fromEntries(t.map(([x, v]) => [kisa(id, x), HARF[v]])) }),
        ...(k.bitti && { b: k.bitti.slice(0, 16) + 'Z' }),
        ...(k.soru && { q: k.soru.dogru ? 1 : 0 }),
      }];
    }),
  ) as Ozet;
}
export function ozettenDurum(ozet: Ozet): Durum {
  const d: Durum = {};
  for (const [id, k] of Object.entries(ozet)) {
    if (typeof k?.o !== 'string' || !k.o) continue;
    const an = k.b && !Number.isNaN(Date.parse(k.b)) ? new Date(k.b).toISOString() : undefined;
    d[id] = {
      okunan: k.o.split(',').map((x) => `${id}-${x}`),
      tepki: Object.fromEntries(Object.entries(k.t ?? {}).filter(([, h]) => TEPKI[h]).map(([x, h]) => [`${id}-${x}`, TEPKI[h]])),
      basladi: an ?? new Date().toISOString(),
      bitti: an,
    };
  }
  return d;
}

const oku = <T,>(ad: string): T | undefined => {
  try {
    return JSON.parse(localStorage.getItem(ad) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
};

export class PaylasanDepo extends YerelDepo {
  private bag = oku<Bag>(BAG);

  constructor() {
    super();
    this.linktenAl();
    // Link, zaten açık olan sayfada açılırsa sayfa yenilenmez; o zaman yeniden açılır.
    addEventListener('hashchange', () => location.hash.startsWith('#al=') && location.reload());
    addEventListener('online', () => void this.gonder());
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && void this.gonder());
    void this.gonder();
  }

  private linktenAl() {
    const kod = location.hash.match(/^#al=([\w-]+)$/)?.[1];
    if (!kod) return;
    history.replaceState(null, '', location.pathname);
    try {
      const ham = Uint8Array.from(atob(kod.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      const v = JSON.parse(new TextDecoder().decode(ham)) as Partial<Bag> & { d?: Ozet };
      // Bağlı bir telefon başka birinin linkiyle başka forma çevrilemez.
      if (!this.bag && /^[\w-]{20,}$/.test(v.f ?? '') && /^\d+$/.test(v.a ?? '')) {
        this.bag = { f: v.f!, a: v.a! };
        localStorage.setItem(BAG, JSON.stringify(this.bag));
      }
      for (const [id, k] of Object.entries(ozettenDurum(v.d ?? {}))) void this.kaydet(id, birlestir(k, this.kayit(id)));
    } catch {
      /* bozuk link: hiçbir şey değişmez */
    }
  }

  /** Son gönderilenden farklıysa tam özeti yollar. Yanıt okunamaz; ağ yoksa bir sonraki fırsatta yinelenir. */
  private async gonder() {
    if (!this.bag || !navigator.onLine) return;
    const ozet = JSON.stringify(ozetle(await this.yukle()));
    if (ozet === '{}' || ozet === localStorage.getItem(GIDEN)) return;
    try {
      await fetch(`https://docs.google.com/forms/d/e/${this.bag.f}/formResponse`, {
        method: 'POST', mode: 'no-cors', keepalive: true, credentials: 'omit',
        body: new URLSearchParams({ [`entry.${this.bag.a}`]: ozet }),
      });
      localStorage.setItem(GIDEN, ozet);
    } catch {
      /* çevrimdışı */
    }
  }
}
