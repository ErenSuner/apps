import type { Dizi, Durum, Kayit } from './tipler';

/** Zevk hesabı için hikâye ile dizi aynı şeydir. */
type Is = Pick<Dizi, 'id' | 'topic' | 'etiket' | 'agirlik'> & { eklendi?: string; dizi?: string; bolumler?: unknown[] };

export const gunu = (an: number | string) => new Date(an).toLocaleDateString('sv');
export const gunEkle = (gun: string, n: number) => {
  const t = new Date(`${gun}T12:00:00`);
  t.setDate(t.getDate() + n);
  return t.toLocaleDateString('sv');
};
/** Aynı gün ve aynı kimlik için hep aynı kalan 0-1 arası sayı. */
export const zar = (metin: string) => ([...metin].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) % 1000) / 1000;

const arada = (x: number, en: number) => Math.max(-en, Math.min(en, x));

/** Bir kaydın sevgi puanı: açık işaret ağır basar, açmamak ya da geçmek zayıf işarettir. */
export function sevgi(k: Kayit | undefined): number {
  if (!k) return 0;
  if (k.begeni) return k.begeni * 2;
  const tepki = Object.values(k.tepki).reduce((t, x) => t + (x === 'sasirtti' ? 0.5 : x === 'sikti' ? -1 : 0), 0);
  return arada(tepki + (k.bitti ? 0.5 : 0) - (k.gecildi ? 0.7 : 0) - (k.oneri?.elendi ? 0.5 : 0), 2);
}

/** Son yazılanlar biraz öne geçer. Diziler ve kısa hikâyeler ayrı sayılır, bölümler sayılmaz. */
const TAZE = 15;
function tazelik(isler: Is[]): Map<string, number> {
  const sonuc = new Map<string, number>();
  for (const grup of [isler.filter((s) => s.bolumler), isler.filter((s) => !s.bolumler && !s.dizi)])
    grup
      .filter((s) => s.eklendi)
      .sort((a, b) => b.eklendi!.localeCompare(a.eklendi!))
      .slice(0, TAZE)
      .forEach((s, i) => sonuc.set(s.id, 1.5 * (1 - i / TAZE)));
  return sonuc;
}

/** Bir hikâyenin sıradaki yeri: genel ağırlığı, yeniliği, okurun benzerlerine verdiği işaretler ve her gün değişen küçük bir zar. */
export function puanla(isler: Is[], durum: Durum, gun: string): (s: Is) => number {
  const puan = new Map<string, number>();
  const anahtarlar = (s: Is) => [s.topic.toLocaleLowerCase('tr'), ...(s.etiket ?? [])];
  for (const s of isler) {
    const p = sevgi(durum[s.id]);
    if (p) for (const a of anahtarlar(s)) puan.set(a, (puan.get(a) ?? 0) + p);
  }
  const taze = tazelik(isler);
  return (s) => {
    const a = anahtarlar(s);
    const yakinlik = a.reduce((t, x) => t + arada(puan.get(x) ?? 0, 4), 0) / a.length;
    return (s.agirlik ?? 2) * 1.6 + yakinlik + (s.eklendi ? 0.8 : 0) + (taze.get(s.id) ?? 0) + zar(gun + s.id) * 0.9;
  };
}
