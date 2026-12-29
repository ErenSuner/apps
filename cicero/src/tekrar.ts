import { gunEkle, gunu } from './zevk';
import type { Durum, Kayit, Seri } from './tipler';

/** Hatırlandıkça açılan aralıklar, gün olarak. Unutulan soru ertesi gün yeniden gelir. */
export const ARALIKLAR = [1, 3, 7, 16, 35, 90, 180];
/** Bir günde en çok bu kadar sorulur. Kalanlar borç değildir: sayılmaz, gösterilmez, sırası gelince sorulur. */
export const GUNLUK = 5;
const YENI = 3;

export type Hatirlatma = { seri: Seri; no: number; soru: string; cevap: string };

export const sorulari = (s: Seri): { soru: string; cevap: string }[] =>
  s.hatirla ?? (s.question ? [{ soru: s.question.text, cevap: `${s.question.options[s.question.answer]}. ${s.question.explain}` }] : []);

/** Bugün sorulacaklar: önce en taze olanlar (en çabuk onlar unutulur), araya en çok üç yeni soru. */
export function bugunku(seriler: Seri[], durum: Durum, an: number): Hatirlatma[] {
  const gun = gunu(an);
  let kalan = GUNLUK;
  const donen: (Hatirlatma & { p: number })[] = [];
  const yeni: (Hatirlatma & { p: number })[] = [];
  for (const seri of seriler) {
    const k = durum[seri.id];
    if (!k?.bitti || k.begeni === -1) continue;
    const onem = (seri.agirlik ?? 2) + (k.begeni ? 1 : 0);
    sorulari(seri).forEach((s, no) => {
      const t = k.tekrar?.[no];
      if (t?.[2] === gun) kalan--;
      else if (t) t[1] <= gun && donen.push({ seri, no, ...s, p: t[0] * 10 - onem });
      else if (gunu(k.bitti!) < gun) yeni.push({ seri, no, ...s, p: no * 10 - onem });
    });
  }
  const sirala = <T extends { p: number }>(l: T[]) => l.sort((a, b) => a.p - b.p);
  const taze = sirala(yeni).slice(0, YENI);
  return [...sirala(donen).slice(0, GUNLUK - Math.min(taze.length, 1)), ...taze].slice(0, Math.max(0, kalan)).map(({ p: _, ...h }) => h);
}

/** Cevap kaydı. Aynı gün ikinci kez sorulan soru ilk cevabın sonucunu değiştirmez. */
export function cevapYaz(k: Kayit, no: number, dogru: boolean, an: number): Kayit {
  const gun = gunu(an);
  const eski = k.tekrar?.[no];
  if (eski?.[2] === gun) return k;
  const kutu = dogru ? Math.min((eski?.[0] ?? 0) + 1, ARALIKLAR.length - 1) : 0;
  return { ...k, tekrar: { ...k.tekrar, [no]: [kutu, gunEkle(gun, ARALIKLAR[kutu]), gun, dogru ? 1 : 0] } };
}

/** Son sorulduğunda hatırlanan bilgi sayısı. */
export const hatirlanan = (durum: Durum) => Object.values(durum).reduce((t, k) => t + Object.values(k.tekrar ?? {}).filter((x) => x[3]).length, 0);
