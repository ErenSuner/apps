import type { Durum, Kayit, Oge, Seri } from './tipler';

const GUN = 86_400_000;
/** Bir seri bittikten kaç gün sonra hatırlama sorusu gelir. */
export const SORU_GECIKMESI = 3 * GUN;

export const bosKayit = (): Kayit => ({ okunan: [], tepki: {} });

export function bittiMi(seri: Seri, durum: Durum): boolean {
  const okunan = durum[seri.id]?.okunan ?? [];
  return seri.cards.every((k) => okunan.includes(k.id));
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
  };
}

/** Sıkılan konuları geriye atar, hiçbirini tamamen kapatmaz. */
function konuPuani(seriler: Seri[], durum: Durum): Map<string, number> {
  const puan = new Map<string, number>();
  for (const s of seriler)
    for (const t of Object.values(durum[s.id]?.tepki ?? {}))
      puan.set(s.topic, (puan.get(s.topic) ?? 0) + (t === 'sikti' ? 1 : t === 'sasirtti' ? -1 : 0));
  return puan;
}

/** Okunmamış serileri, art arda (ve dünle bugün arasında) aynı konu gelmeyecek biçimde sıralar. */
export function sirala(seriler: Seri[], durum: Durum): Seri[] {
  const baslanan = seriler
    .filter((s) => durum[s.id]?.basladi)
    .sort((a, b) => (durum[a.id].basladi! < durum[b.id].basladi! ? -1 : 1));
  const yarim = baslanan.filter((s) => !bittiMi(s, durum)).reverse();
  const kalan = seriler.filter((s) => !durum[s.id]?.basladi);
  const puan = konuPuani(seriler, durum);
  const bekleyen = kalan
    .map((s, i) => ({ s, i: i + Math.max(0, puan.get(s.topic) ?? 0) * 3 }))
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s);

  const gecmis = [...baslanan.filter((s) => bittiMi(s, durum)), ...yarim].map((s) => s.topic);
  const sonuc = [...yarim];
  while (bekleyen.length) {
    let secilen = -1;
    for (let pencere = 4; secilen < 0 && pencere >= 0; pencere--) {
      const yakin = pencere ? gecmis.slice(-pencere) : [];
      secilen = bekleyen.findIndex((s) => !yakin.includes(s.topic));
    }
    const [s] = bekleyen.splice(secilen, 1);
    sonuc.push(s);
    gecmis.push(s.topic);
  }
  return sonuc;
}

export function sorulacaklar(seriler: Seri[], durum: Durum, simdi: number): Seri[] {
  return seriler
    .filter((s) => {
      const k = durum[s.id];
      return s.question && k?.bitti && !k.soru && simdi - Date.parse(k.bitti) >= SORU_GECIKMESI;
    })
    .sort((a, b) => (durum[a.id].bitti! < durum[b.id].bitti! ? -1 : 1));
}

export const seriOgeleri = (seri: Seri): Oge[] => seri.cards.map((_, sira) => ({ tip: 'kart', seri, sira }));

/** Açılıştaki akış: yarım kalan seri, sonra yeniler; araya en fazla birer hatırlama sorusu. */
export function akisKur(seriler: Seri[], durum: Durum, simdi: number): Oge[] {
  const sorular = sorulacaklar(seriler, durum, simdi);
  const ogeler: Oge[] = [];
  const sira = sirala(seriler, durum);
  const yarimVar = sira[0] && durum[sira[0].id]?.basladi;
  sira.forEach((s, i) => {
    if (sorular.length && !(i === 0 && yarimVar)) ogeler.push({ tip: 'soru', seri: sorular.shift()! });
    ogeler.push(...seriOgeleri(s));
  });
  for (const s of sorular) ogeler.push({ tip: 'soru', seri: s });
  ogeler.push({ tip: 'son' });
  return ogeler;
}

/** Uygulama açıkken gelen yeni serileri, okunan yeri kaydırmadan akışın sonuna ekler. */
export function akisaEkle(ogeler: Oge[], seriler: Seri[], durum: Durum): Oge[] {
  const var_ = new Set(ogeler.flatMap((o) => (o.tip === 'kart' ? [o.seri.id] : [])));
  const yeni = sirala(seriler, durum).filter((s) => !var_.has(s.id));
  if (!yeni.length) return ogeler;
  return [...ogeler.filter((o) => o.tip !== 'son'), ...yeni.flatMap(seriOgeleri), { tip: 'son' }];
}

/** Açılışta hangi karttan devam edileceği: yarım serinin okunmamış ilk kartı. */
export function baslangicSirasi(ogeler: Oge[], durum: Durum): number {
  const ilk = ogeler[0];
  if (ilk?.tip !== 'kart') return 0;
  const okunan = durum[ilk.seri.id]?.okunan ?? [];
  const i = ilk.seri.cards.findIndex((k) => !okunan.includes(k.id));
  return Math.max(0, i);
}
