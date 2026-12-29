/** Konular geniş raflarda toplanır; her konuya ayrı raf açılsa çoğunda tek hikâye dururdu. İlk uyan raf geçerlidir. */
const RAFLAR: [string, RegExp][] = [
  ['Popüler kültür', /popüler|film|sinema|çizgi|animasyon|oyun|hayali dünya|sevilen kitap/i],
  ['Destanlar ve efsaneler', /destan|mitoloji|efsane|masal/i],
  ['Din ve düşünce', /^din|felsefe|inanç/i],
  ['Sanat', /sanat|müzik|mimar/i],
  ['Edebiyat ve dil', /edebiyat|^dil/i],
  ['Bilim ve canlılar', /bilim|doğa|hayvan|canlı|deniz|bitki|vücu|sağlık|tıp|beyin|psikoloji|icat|teknoloji|mühendis|uzay|fizik/i],
  ['Tarih', /tarih|atatürk|savaş|siyaset/i],
];
/** Bu raf hep başta durur; öbürleri içindeki en yeni eserin sırasıyla dizilir. */
const BASTA = 'Popüler kültür';
export const rafSirasi = (a: string, b: string) => Number(b === BASTA) - Number(a === BASTA);
export function raflaraDiz<T extends { topic: string; eklendi?: string }>(isler: T[]): { ad: string; isler: T[] }[] {
  const raflar = new Map<string, T[]>();
  for (const x of isler) raflar.set(rafi(x.topic), [...(raflar.get(rafi(x.topic)) ?? []), x]);
  const son = (l: T[]) => l.reduce((t, x) => ((x.eklendi ?? '') > t ? x.eklendi! : t), '');
  return [...raflar].map(([ad, l]) => ({ ad, isler: l })).sort((a, b) => rafSirasi(a.ad, b.ad) || son(b.isler).localeCompare(son(a.isler)) || a.ad.localeCompare(b.ad, 'tr'));
}
export const rafi = (konu: string, baska = 'Gündelik hayat') => RAFLAR.find(([, r]) => r.test(konu))?.[0] ?? baska;
