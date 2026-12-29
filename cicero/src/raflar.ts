/** Konular geniş raflarda toplanır; her konuya ayrı raf açılsa çoğunda tek hikâye dururdu. İlk uyan raf geçerlidir. */
const RAFLAR: [string, RegExp][] = [
  ['Destanlar ve efsaneler', /destan|mitoloji|efsane|masal/i],
  ['Din ve düşünce', /^din|felsefe|inanç/i],
  ['Sanat', /sanat|müzik|mimar/i],
  ['Edebiyat ve sinema', /edebiyat|film|sinema|^dil/i],
  ['Bilim ve canlılar', /bilim|doğa|hayvan|canlı|deniz|bitki|vücu|sağlık|tıp|beyin|psikoloji|icat|teknoloji|mühendis|uzay|fizik/i],
  ['Tarih', /tarih|atatürk|savaş|siyaset/i],
];
export const rafi = (konu: string, baska = 'Gündelik hayat') => RAFLAR.find(([, r]) => r.test(konu))?.[0] ?? baska;
