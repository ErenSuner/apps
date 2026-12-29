import type { Durum, Kayit, Oge, Seri } from './tipler';

const GUN = 86_400_000;
/** Bir seri bittikten kaç gün sonra hatırlama sorusu gelir. */
export const SORU_GECIKMESI = 3 * GUN;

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
  const gecildi = (s: Seri) => !!durum[s.id]?.gecildi;
  const yarim = baslanan.filter((s) => !bittiMi(s, durum) && !gecildi(s)).reverse();
  const kalan = seriler.filter((s) => !bittiMi(s, durum) && (!durum[s.id]?.basladi || gecildi(s)));
  const puan = konuPuani(seriler, durum);
  // Sonradan yazılanlar okunanlara göre seçilmiştir: eskilerin arasına, birer atlayarak girer. Geçilenler en sona kalır.
  const yeniler = kalan.filter((s) => s.eklendi).sort((a, b) => (a.eklendi! > b.eklendi! ? -1 : 1));
  const eskiler = kalan.filter((s) => !s.eklendi);
  const bekleyen = kalan
    .map((s) => ({ s, i: (s.eklendi ? yeniler.indexOf(s) * 2 + 0.5 : eskiler.indexOf(s)) + Math.max(0, puan.get(s.topic) ?? 0) * 3 + (gecildi(s) ? 1000 : 0) }))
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

export const kartOgeleri = (seri: Seri): Oge[] => seri.cards.map((_, sira) => ({ tip: 'kart', seri, sira }));
/** Akıştaki bir hikâye: kartları, varsa bir hatırlama sorusu, en sonda sıradakini haber veren ara sayfa. */
const hikayeOgeleri = (seri: Seri, soru?: Seri): Oge[] => [...kartOgeleri(seri), ...(soru ? [{ tip: 'soru', seri: soru } as const] : []), { tip: 'gecis', seri }];

/** Açılıştaki akış: yarım kalan seri, sonra yeniler; hikâyelerin sonuna en fazla birer hatırlama sorusu. */
export function akisKur(seriler: Seri[], durum: Durum, simdi: number): Oge[] {
  const sorular = sorulacaklar(seriler, durum, simdi);
  const ogeler = sirala(seriler, durum).flatMap((s) => hikayeOgeleri(s, sorular.shift()));
  return [...ogeler, ...sorular.map((s): Oge => ({ tip: 'soru', seri: s })), { tip: 'son' }];
}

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

/** Açılışta hangi karttan devam edileceği: yarım serinin okunmamış ilk kartı. */
export function baslangicSirasi(ogeler: Oge[], durum: Durum): number {
  const ilk = ogeler[0];
  if (ilk?.tip !== 'kart') return 0;
  return kalinan(ilk.seri, durum);
}
