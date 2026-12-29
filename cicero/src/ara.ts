import { rafi } from './raflar';
import type { Seri } from './tipler';

const sade = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/[’']/g, ' ');

type Satir = { seri: Seri; baslik: string; konu: string; kartlar: { baslik: string; metin: string }[] };
export type Sonuc = { seri: Seri; /** Eşleşme bir kartın içindeyse o kartın sırası. */ kart?: number };

export function dizinle(seriler: Seri[]): Satir[] {
  return seriler.map((seri) => ({
    seri,
    baslik: ` ${sade(seri.title)}`,
    konu: ` ${sade([seri.topic, rafi(seri.topic), ...(seri.etiket ?? [])].join(' '))}`,
    kartlar: seri.cards.map((k) => ({ baslik: ` ${sade(k.title)}`, metin: ` ${sade(k.body)}`.replace(/\s+/g, ' ') })),
  }));
}

const gecer = (alan: string, sorgu: string) => {
  const kelimeler = sade(sorgu).split(/\s+/).filter(Boolean);
  return kelimeler.length > 0 && kelimeler.every((k) => alan.search(new RegExp(`[^\\p{L}\\p{N}]${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u')) >= 0);
};
/** Tek bir metinde arar. */
export const eslesir = (sorgu: string, metin: string) => gecer(` ${sade(metin)}`, sorgu);

/** Türkçe harf ayrımı gözetmeden arar. Yazılan her kelime, bir kelimenin başında geçmelidir. */
export function ara(dizin: Satir[], sorgu: string): Sonuc[] {
  const var_ = (alan: string) => gecer(alan, sorgu);
  const bulunan: (Sonuc & { puan: number })[] = [];
  for (const s of dizin) {
    if (var_(s.baslik)) bulunan.push({ seri: s.seri, puan: 0 });
    else if (var_(s.konu)) bulunan.push({ seri: s.seri, puan: 1 });
    else {
      const b = s.kartlar.findIndex((k) => var_(k.baslik));
      const m = b >= 0 ? b : s.kartlar.findIndex((k) => var_(k.baslik + k.metin));
      if (m >= 0) bulunan.push({ seri: s.seri, kart: m, puan: b >= 0 ? 2 : 3 });
      else if (var_([s.baslik, s.konu, ...s.kartlar.flatMap((k) => [k.baslik, k.metin])].join(' '))) bulunan.push({ seri: s.seri, puan: 4 });
    }
  }
  return bulunan.sort((a, b) => a.puan - b.puan).map(({ seri, kart }) => ({ seri, ...(kart !== undefined && { kart }) }));
}
