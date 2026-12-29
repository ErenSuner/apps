import { birlestir } from '../akis';
import type { Dizi, Durum, Gorsel, Kayit, Seri, Tepki } from '../tipler';
import { seriGecerliMi } from './claude';
import { YerelDepo } from './yerel';

/**
 * Kurulu uygulamanın deposu. Okumalar önce telefona yazılır, sonra bir kopyası Supabase'e gider;
 * yeni hikâyeler buna göre yazılır ve oradan gelir. Aşağıdaki anahtar istemci kodu içindir, gizli değildir:
 * okumaları yalnızca yazabilir, kimse onunla geri okuyamaz. Depo kapalıysa uygulama aynen çalışır.
 */
const DEPO = 'https://nqvzggttlswdvfyncgaz.supabase.co/rest/v1';
const ANAHTAR = 'sb_publishable_abztclRBi6yEpCSlUkPnVA_vVVVWpD8';
const CIHAZ = 'cicero.cihaz.v1';
const GIDEN = 'cicero.gonderilen.v1';
const DENEME = 'cicero.deneme';
const BEKLE_MS = 5000;
const EN_COK_BAYT = 40_000; // sayfa kapanırken gönderilen istek 64 KB'ı aşamaz

const oku = <T,>(ad: string): T | undefined => {
  try {
    return JSON.parse(localStorage.getItem(ad) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
};
const sakla = (ad: string, v: unknown) => {
  try {
    localStorage.setItem(ad, JSON.stringify(v));
  } catch {
    /* dolu ya da kapalı depo */
  }
};

/** Kısa parmak izi: hangi kaydın gönderildiğini tutmak için, güvenlik için değil. */
export const iz = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${s.length.toString(36)}.${h.toString(36)}`;
};

/** Henüz gönderilmemiş ya da değişmiş kayıtları, tek isteğe sığacak kadarlık parçalara böler. */
export function parcala(durum: Durum, giden: Record<string, string>, enCok = EN_COK_BAYT): Durum[] {
  const parcalar: Durum[] = [];
  let boy = Infinity;
  for (const [id, k] of Object.entries(durum)) {
    if (!k.okunan.length && !Object.keys(k.tepki).length && !k.soru && !k.gecildi && !k.begeni && !k.oneri) continue;
    const metin = JSON.stringify(k);
    if (giden[id] === iz(metin)) continue;
    const b = new TextEncoder().encode(metin).length + id.length + 8;
    if (b > 4000) continue;
    if (boy + b > enCok) {
      parcalar.push({});
      boy = 0;
    }
    parcalar[parcalar.length - 1][id] = k;
    boy += b;
  }
  return parcalar;
}

const HARF: Record<string, Tepki> = { s: 'sasirtti', b: 'biliyordum', x: 'sikti' };
type Ozet = Record<string, { o: string; t?: Record<string, string>; b?: string }>;
/** Eski sayfadaki okumaları taşıyan linkin içeriği. */
export function ozettenDurum(ozet: Ozet): Durum {
  const d: Durum = {};
  for (const [id, k] of Object.entries(ozet)) {
    if (typeof k?.o !== 'string' || !k.o) continue;
    const an = k.b && !Number.isNaN(Date.parse(k.b)) ? new Date(k.b).toISOString() : undefined;
    d[id] = {
      okunan: k.o.split(',').map((x) => `${id}-${x}`),
      tepki: Object.fromEntries(Object.entries(k.t ?? {}).filter(([, h]) => HARF[h]).map(([x, h]) => [`${id}-${x}`, HARF[h]])),
      basladi: an ?? new Date().toISOString(),
      bitti: an,
    };
  }
  return d;
}

async function gonderIstek(p_cihaz: string, p_anahtar: string, p_kayitlar: Durum): Promise<boolean> {
  const y = await fetch(`${DEPO}/rpc/okuma_gonder`, {
    method: 'POST', keepalive: true, headers: { apikey: ANAHTAR, 'content-type': 'application/json' },
    body: JSON.stringify({ p_cihaz, p_anahtar, p_kayitlar }),
  });
  if (!y.ok) throw new Error(`gönderilemedi ${y.status}`);
  return (await y.json()) === true;
}

/** `#deneme=ID` ile gelindiyse doğrudan açılacak hikâye. */
export let acilacak: string | undefined;

/** '1': yerelde de gönder, '0': yayında da gönderme, yoksa adrese bakılır. */
function denemeMi(): boolean | undefined {
  const h = location.hash.match(/^#deneme(?:=([a-z0-9-]+))?$/);
  if (h) {
    acilacak = h[1];
    history.replaceState(null, '', location.pathname);
    sakla(DENEME, 0);
    // Gönderme yolu açık mı: sabit deneme cihazı tek bir uydurma kayıt yazar, sonucu konsolda görünür.
    void gonderIstek('00000000-0000-4000-8000-000000000001', 'deneme'.repeat(8), { 'deneme-kayit': { okunan: ['deneme-kayit-1'], tepki: {} } }).then((d) => console.info('deneme kaydı', d), (h) => console.warn('deneme kaydı', h));
  }
  const d = oku<number>(DENEME);
  return d === undefined ? undefined : d === 1;
}

function cihaz(): { id: string; anahtar: string } {
  const var_ = oku<{ id: string; anahtar: string }>(CIHAZ);
  if (var_?.id && var_.anahtar) return var_;
  const yeni = { id: crypto.randomUUID(), anahtar: [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('') };
  sakla(CIHAZ, yeni);
  return yeni;
}

export class UygulamaDepo extends YerelDepo {
  /** Denemeler gerçek okuma gibi görünmesin: yalnız yayındaki adres gönderir, `#deneme` ile açılan tarayıcı hiç göndermez. */
  private acik = denemeMi() ?? location.hostname.endsWith('.github.io');
  private vakit = 0;
  private zaman?: ReturnType<typeof setTimeout>;
  private gidiyor = false;
  private hata = 0;
  private gelince?: (s: Seri[], d?: Dizi[]) => void;

  constructor() {
    super();
    this.linktenAl();
    // Link, zaten açık olan sayfada açılırsa sayfa yenilenmez; o zaman yeniden açılır.
    addEventListener('hashchange', () => location.hash.startsWith('#al=') && location.reload());
    addEventListener('online', () => (this.planla(0), void this.serileriAl()));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void this.gonder();
      else void this.serileriAl();
    });
    setInterval(() => document.visibilityState === 'visible' && void this.serileriAl(), 3_600_000);
    this.planla(1500);
  }

  async kaydet(id: string, kayit: Kayit) {
    await super.kaydet(id, kayit);
    this.planla(BEKLE_MS);
  }

  yeniSeriler(gelince: (seriler: Seri[], diziler?: Dizi[]) => void) {
    this.gelince = gelince;
    void this.serileriAl('force-cache').then(() => this.serileriAl());
  }

  /** 'force-cache': telefondaki kopya varsa ağa çıkmadan hemen gelir. */
  private async serileriAl(cache?: RequestCache) {
    try {
      const al = async <T,>(tablo: string) => {
        const y = await fetch(`${DEPO}/${tablo}?select=id,veri,eklendi&order=eklendi`, { cache, headers: { apikey: ANAHTAR } });
        return y.ok ? ((await y.json()) as { veri: T; eklendi: string }[]) : [];
      };
      const gorsel = <G extends Gorsel>(g: G): G => ({ ...g, file: g?.file || g?.url || '' });
      const [s, d] = await Promise.all([al<Seri>('seriler'), al<Dizi>('diziler').catch(() => [])]);
      const seriler = s.map(({ veri, eklendi }) => ({ ...veri, eklendi, cards: veri?.cards?.map((k) => ({ ...k, image: gorsel(k.image) })) })).filter(seriGecerliMi);
      const diziler = d.map(({ veri, eklendi }) => ({ ...veri, eklendi, kapak: gorsel(veri?.kapak) })).filter((x) => x.id && x.title && x.topic && x.bolumler?.length);
      this.gelince?.(seriler, diziler);
    } catch {
      /* ağ yok ya da depo kapalı: pakettekiler ve önbellektekiler yeter */
    }
  }

  private planla(ms: number) {
    if (!this.acik) return;
    const an = Date.now() + ms;
    if (this.vakit && this.vakit <= an) return; // zaten daha erken gidecek
    clearTimeout(this.zaman);
    this.vakit = an;
    this.zaman = setTimeout(() => void this.gonder(), ms);
  }

  private async gonder() {
    this.vakit = 0;
    if (!this.acik || this.gidiyor || !navigator.onLine) return;
    this.gidiyor = true;
    clearTimeout(this.zaman);
    try {
      const giden = oku<Record<string, string>>(GIDEN) ?? {};
      const { id, anahtar } = cihaz();
      for (const p_kayitlar of parcala(await this.yukle(), giden)) {
        if (!(await gonderIstek(id, anahtar, p_kayitlar))) throw new Error('kabul edilmedi');
        for (const [s, k] of Object.entries(p_kayitlar)) giden[s] = iz(JSON.stringify(k));
        sakla(GIDEN, giden);
      }
      this.hata = 0;
    } catch {
      this.hata++;
      if (this.hata < 6) this.planla(Math.min(600_000, 15_000 * 3 ** this.hata));
    }
    this.gidiyor = false;
    // Gönderim sürerken yeni kart okunduysa o da gitsin.
    if (!this.hata && parcala(await this.yukle(), oku(GIDEN) ?? {}).length) this.planla(BEKLE_MS);
  }

  private linktenAl() {
    const kod = location.hash.match(/^#al=([\w-]+)$/)?.[1];
    if (!kod) return;
    history.replaceState(null, '', location.pathname);
    try {
      const ham = Uint8Array.from(atob(kod.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      const { d } = JSON.parse(new TextDecoder().decode(ham)) as { d?: Ozet };
      for (const [id, k] of Object.entries(ozettenDurum(d ?? {}))) void this.kaydet(id, birlestir(k, this.kayit(id)));
    } catch {
      /* bozuk link: hiçbir şey değişmez */
    }
  }
}
