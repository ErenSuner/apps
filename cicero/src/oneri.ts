import { puanla } from './zevk';
import type { Dizi, Durum, Kayit, Seri } from './tipler';

const GUN = 86_400_000;
const EN_COK_GIRIS = 4;
const DINLENME = 30 * GUN;

export type Oneri = { tip: 'seri'; is: Seri } | { tip: 'dizi'; is: Dizi };

/** Birkaç girişte ya da iki gün boyunca görülüp açılmamış öneri yerini yenisine bırakır. */
export const eskidi = (o: Kayit['oneri'], an: number) => !!o && !o.elendi && (o.n >= EN_COK_GIRIS || (o.n >= 2 && an - Date.parse(o.ilk) >= 2 * GUN));

export function goruldu(k: Kayit, an: string): Kayit {
  const o = k.oneri;
  return { ...k, oneri: !o || o.elendi ? { n: 1, ilk: an } : { ...o, n: o.n + 1 } };
}

export const diziOkunan = (d: Dizi, durum: Durum) => d.bolumler.filter((b) => durum[b.id]?.bitti).length;
export const diziBasladi = (d: Dizi, durum: Durum) => d.bolumler.some((b) => durum[b.id]?.basladi);

/**
 * Bu girişin önerileri. Ekrandakiler ve görülmekte olanlar yerinde kalır, eskiyenlerin yerine yenisi gelir.
 * Yeniler hep aynı yerden seçilmez: bir dizi, puanı yüksek farklı konular ve hiç okunmamış bir konu.
 */
export function oneriSec(seriler: Seri[], diziler: Dizi[], durum: Durum, an: number, gun: string, gosterilen: string[] = [], adet = 5): { oneriler: Oneri[]; elenen: string[] } {
  const puan = puanla([...seriler, ...diziler], durum, gun);
  const hepsi: Oneri[] = [
    ...diziler.filter((d) => !diziBasladi(d, durum) && seriler.some((s) => s.dizi === d.id)).map((is) => ({ tip: 'dizi', is }) as const),
    ...seriler.filter((s) => !s.dizi && !durum[s.id]?.basladi && !durum[s.id]?.gecildi).map((is) => ({ tip: 'seri', is }) as const),
    // Ağırlığı 1 olan yan bilgiler burada önerilmez; akışta ve Keşfet'te durur.
  ].filter((o) => durum[o.is.id]?.begeni !== -1 && (o.is.agirlik ?? 2) > 1);
  const kayit = (o: Oneri) => durum[o.is.id]?.oneri;
  const elenen = hepsi.filter((o) => eskidi(kayit(o), an)).map((o) => o.is.id);
  const dinlenen = (o: Oneri) => elenen.includes(o.is.id) || (!!kayit(o)?.elendi && an - Date.parse(kayit(o)!.elendi!) < DINLENME);

  const yer = (o: Oneri) => (gosterilen.includes(o.is.id) ? gosterilen.indexOf(o.is.id) : 99);
  const secilen = hepsi.filter((o) => (yer(o) < 99 || (kayit(o) && !kayit(o)!.elendi)) && !dinlenen(o)).sort((a, b) => yer(a) - yer(b)).slice(0, adet);
  // Hepsi görülmüşse en eskiden elenenler geri döner.
  const sonra = (o: Oneri) => (elenen.includes(o.is.id) ? 'z' : dinlenen(o) ? kayit(o)!.elendi! : '');
  const sirali = hepsi.filter((o) => !secilen.includes(o)).sort((a, b) => (sonra(a) < sonra(b) ? -1 : sonra(a) > sonra(b) ? 1 : puan(b.is) - puan(a.is)));
  const al = (uygun: (o: Oneri) => boolean) => {
    const i = secilen.length < adet ? sirali.findIndex(uygun) : -1;
    if (i >= 0) secilen.push(...sirali.splice(i, 1));
    return i >= 0;
  };
  const okunanKonular = new Set(seriler.filter((s) => durum[s.id]?.basladi).map((s) => s.topic));
  const ayri = (o: Oneri) => !secilen.some((x) => x.is.topic === o.is.topic);
  // Yeni gelen temel bir dizi hemen görünsün: en başa geçer, gerekirse sondaki öneri yerini verir. Uygulama açıkken ekrandaki dizi değişmez.
  const sonDizi = secilen.reduce((t, o) => (o.tip === 'dizi' && (o.is.eklendi ?? '') > t ? o.is.eklendi! : t), '');
  const dizi = (!gosterilen.length || !sonDizi) && sirali.find((o) => o.tip === 'dizi' && !dinlenen(o) && (!sonDizi || (o.is.agirlik === 3 && (o.is.eklendi ?? '') > sonDizi)));
  if (dizi) {
    sirali.splice(sirali.indexOf(dizi), 1);
    secilen.unshift(dizi);
    // Arka arkaya yeni diziler gelse de kısa hikâyelere yer kalır.
    if (secilen.filter((o) => o.tip === 'dizi').length > 3) secilen.splice(secilen.findLastIndex((o) => o.tip === 'dizi'), 1);
    secilen.splice(adet);
  }
  if (!secilen.some((o) => !okunanKonular.has(o.is.topic))) al((o) => !dinlenen(o) && !okunanKonular.has(o.is.topic));
  while (al((o) => !dinlenen(o) && ayri(o)));
  while (al(() => true));
  return { oneriler: secilen, elenen };
}
