import type { Hatirlatma } from './tekrar';
import type { Dizi, Durum, Kayit, Oge, Seri } from './tipler';
import { gunu, puanla } from './zevk';

export const bosKayit = (): Kayit => ({ okunan: [], tepki: {} });

export function bittiMi(seri: Seri, durum: Durum): boolean {
  const okunan = durum[seri.id]?.okunan ?? [];
  return seri.cards.every((k) => okunan.includes(k.id));
}

/** Bir kart gerçekten okununca. Son karta varıldıysa ve en az yarısı okunduysa aradaki hızlı geçilenler de okunmuş sayılır. */
export function okunduYaz(seri: Seri, k: Kayit, sira: number, an: string): Kayit {
  const id = seri.cards[sira].id;
  if (k.okunan.includes(id)) return k;
  const okunan = seri.cards.map((c) => c.id).filter((c) => c === id || k.okunan.includes(c));
  const yeni: Kayit = { ...k, okunan, basladi: k.basladi ?? an };
  delete yeni.gecildi;
  return sira === seri.cards.length - 1 ? gectiYaz(seri, yeni, an) : tamamla(seri, yeni, an);
}
const tamamla = (seri: Seri, k: Kayit, an: string): Kayit => (seri.cards.every((c) => k.okunan.includes(c.id)) ? { ...k, bitti: k.bitti ?? an } : k);

/** Hikâyenin sonuna gelinince: yarısı okunduysa biter, okunmadıysa geçilmiş sayılır. */
export function gectiYaz(seri: Seri, k: Kayit, an: string): Kayit {
  if (seri.cards.every((c) => k.okunan.includes(c.id))) return k.bitti ? k : { ...k, bitti: an };
  if (k.okunan.length * 2 >= seri.cards.length) return { ...k, okunan: seri.cards.map((c) => c.id), basladi: k.basladi ?? an, bitti: an };
  return { ...k, gecildi: an };
}

/** Hikâyede kalınan yer: en son okunan karttan sonrası; bittiyse baş. */
export function kalinan(seri: Seri, durum: Durum): number {
  const okunan = durum[seri.id]?.okunan ?? [];
  if (bittiMi(seri, durum)) return 0;
  const son = seri.cards.findLastIndex((c) => okunan.includes(c.id));
  return son + 1 < seri.cards.length ? son + 1 : seri.cards.findIndex((c) => !okunan.includes(c.id));
}

/** Aynı serinin iki kaydını (telefondaki ve depodaki) hiçbir okumayı kaybetmeden birleştirir. */
export function birlestir(eski: Kayit | undefined, yeni: Kayit | undefined): Kayit {
  if (!eski) return yeni ?? bosKayit();
  if (!yeni) return eski;
  const erken = (a?: string, b?: string) => (a && b ? (a < b ? a : b) : (a ?? b));
  return {
    okunan: [...new Set([...eski.okunan, ...yeni.okunan])],
    tepki: { ...eski.tepki, ...yeni.tepki },
    basladi: erken(eski.basladi, yeni.basladi),
    bitti: erken(eski.bitti, yeni.bitti),
    soru: yeni.soru ?? eski.soru,
    ...(yeni.gecildi ? { gecildi: yeni.gecildi } : {}),
    ...(yeni.begeni || eski.begeni ? { begeni: yeni.begeni ?? eski.begeni } : {}),
    ...(yeni.oneri || eski.oneri ? { oneri: yeni.oneri ?? eski.oneri } : {}),
    ...(yeni.tekrar || eski.tekrar ? { tekrar: { ...eski.tekrar, ...yeni.tekrar } } : {}),
  };
}

const ARANAN = 6;
/**
 * Akışa girecek kısa hikâyeler: en son yarım kalan, sonra puanına göre öbürleri (yarım olanlar biraz önde), en sonda okumadan geçilenler.
 * Art arda (dünle bugün arasında da) aynı konu gelmesin diye sıradaki, ilk birkaç adayın içinden seçilir.
 * Beğenilmeyen hikâye ve dizi bölümleri akışa girmez.
 */
export function sirala(seriler: Seri[], durum: Durum, gun = gunu(Date.now())): Seri[] {
  const kisa = seriler.filter((s) => !s.dizi && durum[s.id]?.begeni !== -1);
  const baslanan = kisa.filter((s) => durum[s.id]?.basladi).sort((a, b) => (durum[a.id].basladi! < durum[b.id].basladi! ? -1 : 1));
  const gecildi = (s: Seri) => !!durum[s.id]?.gecildi;
  const yarimlar = baslanan.filter((s) => !bittiMi(s, durum) && !gecildi(s));
  const yarim = yarimlar.slice(-1);
  const puan = puanla(seriler, durum, gun);
  const kalan = kisa
    .filter((s) => !bittiMi(s, durum) && !yarim.includes(s))
    .map((s) => ({ s, p: puan(s) + (yarimlar.includes(s) ? 0.7 : 0) }))
    .sort((a, b) => b.p - a.p)
    .map((x) => x.s);

  const gecmis = [...baslanan.filter((s) => bittiMi(s, durum)), ...yarim].map((s) => s.topic);
  const sonuc = [...yarim];
  for (const bekleyen of [kalan.filter((s) => !gecildi(s)), kalan.filter(gecildi)])
    while (bekleyen.length) {
      let secilen = -1;
      for (let pencere = 4; secilen < 0; pencere--) {
        const yakin = pencere ? gecmis.slice(-pencere) : [];
        secilen = bekleyen.slice(0, ARANAN).findIndex((s) => !yakin.includes(s.topic));
      }
      const [s] = bekleyen.splice(secilen, 1);
      sonuc.push(s);
      gecmis.push(s.topic);
    }
  return sonuc;
}

export const kartOgeleri = (seri: Seri, bastan = 0): Oge[] => seri.cards.map((_, sira): Oge => ({ tip: 'kart', seri, sira })).slice(bastan);
/** Akıştaki bir hikâye: kartları, varsa kısa bir tekrar sorusu, en sonda sıradakini haber veren ara sayfa. */
const hikayeOgeleri = (seri: Seri, bastan = 0, soru?: Hatirlatma): Oge[] => [
  ...kartOgeleri(seri, bastan),
  ...(soru ? [{ tip: 'soru', seri: soru.seri, no: soru.no } as const] : []),
  { tip: 'gecis', seri },
];

/**
 * Yeni girişteki akış: bugün sayfası, kaldığı karttan yarım hikâye, sonra yeniler. İki hikâyede bir kısa tekrar sorusu gelir.
 * O sırada önerilen hikâyeler birkaç hikâye geriden gelir, aynı şey iki kez karşısına çıkmasın.
 */
export function akisKur(seriler: Seri[], durum: Durum, sorular: Hatirlatma[] = [], onerilen: Set<string> = new Set()): Oge[] {
  const sira = sirala(seriler, durum);
  const geri = sira.filter((s) => onerilen.has(s.id) && !durum[s.id]?.basladi);
  const once = sira.filter((s) => !geri.includes(s));
  const kalanSorular = [...sorular];
  const ogeler = [...once.slice(0, 5), ...geri, ...once.slice(5)].flatMap((s, i) => hikayeOgeleri(s, durum[s.id]?.gecildi ? 0 : kalinan(s, durum), i % 2 === 0 ? kalanSorular.shift() : undefined));
  return [{ tip: 'bugun' }, ...ogeler, { tip: 'son' }];
}

/** Dizide verilen bölümden, yazılmış son bölüme kadar: her bölümün arasında bir ara sayfa. */
export function diziOgeleri(dizi: Dizi, seriler: Seri[], bolum: string): Oge[] {
  const sirali = dizi.bolumler.map((b) => seriler.find((s) => s.id === b.id));
  const bas = dizi.bolumler.findIndex((b) => b.id === bolum);
  const yazilan: Seri[] = [];
  for (const s of sirali.slice(bas)) {
    if (!s) break;
    yazilan.push(s);
  }
  return yazilan.flatMap((s, i): Oge[] => [...kartOgeleri(s), { tip: i < yazilan.length - 1 ? 'gecis' : 'bitti', seri: s }]);
}
/** Dizide sırası gelen bölüm: bitmemiş ilk bölüm. Hepsi bittiyse yok. */
export const siradakiBolum = (dizi: Dizi, durum: Durum) => dizi.bolumler.find((b) => !durum[b.id]?.bitti);

/** Uygulama açıkken gelen yeni serileri, bakılan hikâyeyi ve ondan sonrakini kaydırmadan ileriye serpiştirir. */
export function akisaEkle(ogeler: Oge[], seriler: Seri[], durum: Durum, aktif = 0): Oge[] {
  const var_ = new Set(ogeler.flatMap((o) => (o.tip === 'kart' ? [o.seri.id] : [])));
  const yeni = sirala(seriler, durum).filter((s) => !var_.has(s.id));
  if (!yeni.length) return ogeler;
  const sonuc: Oge[] = ogeler.filter((o) => o.tip !== 'son');
  const seri = (i: number) => {
    const o = sonuc[i];
    return o?.tip === 'kart' ? o.seri : undefined;
  };
  /** i'nin içinde olduğu hikâyenin bittiği yer: ara sayfasından sonrası. */
  const atla = (i: number) => {
    while (i < sonuc.length && sonuc[i].tip !== 'gecis') i++;
    return Math.min(i + 1, sonuc.length);
  };
  const bitenKonu = (i: number) => {
    const o = sonuc[i];
    return o?.tip === 'gecis' ? o.seri.topic : undefined;
  };
  let yer = atla(atla(aktif));
  for (const s of yeni) {
    let y = yer;
    while (y < sonuc.length && (bitenKonu(y - 1) === s.topic || seri(y)?.topic === s.topic)) y = atla(y);
    sonuc.splice(y, 0, ...hikayeOgeleri(s));
    yer = atla(atla(y));
  }
  return [...sonuc, { tip: 'son' }];
}
