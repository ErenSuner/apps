/** Her konunun kendi rengi var. alan: zemin, yazi: üstündeki yazı, golge: fotoğrafın arkası. Sonraki üçü gece hali. */
type Renk = { alan: string; yazi: string; golge: string; gAlan: string; gYazi: string; gGolge: string };

const RENKLER: Renk[] = [
  { alan: '#dcae84', yazi: '#26150a', golge: '#a97a50', gAlan: '#3a2616', gYazi: '#f6dcc4', gGolge: '#21150b' }, // kil
  { alan: '#f7b92f', yazi: '#261700', golge: '#d8930c', gAlan: '#352302', gYazi: '#ffe7b0', gGolge: '#1f1400' }, // hardal
  { alan: '#3dbdb8', yazi: '#03211f', golge: '#218d89', gAlan: '#05302f', gYazi: '#c4f2ef', gGolge: '#021d1c' }, // turkuaz
  { alan: '#f696b4', yazi: '#2e0514', golge: '#d96a8d', gAlan: '#421025', gYazi: '#ffd7e4', gGolge: '#280613' }, // gül
  { alan: '#84bdf5', yazi: '#051a33', golge: '#5794d3', gAlan: '#0b284a', gYazi: '#d2e7ff', gGolge: '#05162c' }, // gök
  { alan: '#c3b0f7', yazi: '#1a0c3b', golge: '#9780dc', gAlan: '#271651', gYazi: '#e6ddff', gGolge: '#160a33' }, // leylak
  { alan: '#cbd957', yazi: '#1c2102', golge: '#9dac27', gAlan: '#2a3006', gYazi: '#edf5b4', gGolge: '#181c02' }, // fıstık
  { alan: '#f0e3cf', yazi: '#2b1a0c', golge: '#cdb692', gAlan: '#33261a', gYazi: '#f6e9d6', gGolge: '#1e150c' }, // helva
];

const KONULAR: [RegExp, number][] = [
  [/hayali dünya/i, 5],
  [/sevilen kitap/i, 7],
  [/çizgi/i, 4],
  [/animasyon/i, 2],
  [/oyun/i, 6],
  [/popüler müzik/i, 3],
  [/popüler/i, 0],
  [/mitoloji/i, 5],
  [/destan/i, 1],
  [/efsane/i, 2],
  [/^din/i, 7],
  [/atatürk/i, 4],
  [/masal/i, 6],
  [/edebiyat|^sanat$/i, 3],
  [/müzik/i, 5],
  [/felsefe/i, 7],
  [/film/i, 1],
  [/^bilim/i, 4],
  [/tarih|savaş|casus/i, 0],
  [/para|marka|reklam|ekonomi/i, 1],
  [/hayvan|doğa|deniz|bitki/i, 2],
  [/vücut|beden|sağlık|tıp/i, 3],
  [/uzay|fizik|gök/i, 4],
  [/beyin|davranış|zihin|psikoloji|dil/i, 5],
  [/yemek|mutfak/i, 6],
  [/eşya|mühendis|icat|teknoloji|tasarım/i, 7],
  [/suç|dolandır|hack|gizem/i, 1],
  [/yer|kültür|coğrafya|gelenek|şehir/i, 3],
];

export function konuRengi(konu: string): React.CSSProperties {
  let i = KONULAR.find(([r]) => r.test(konu))?.[1];
  if (i === undefined) i = [...konu].reduce((t, h) => (t * 31 + h.codePointAt(0)!) >>> 0, 7) % RENKLER.length;
  const r = RENKLER[i];
  return {
    '--g-alan': r.alan, '--g-yazi': r.yazi, '--g-golge': r.golge,
    '--k-alan': r.gAlan, '--k-yazi': r.gYazi, '--k-golge': r.gGolge,
  } as React.CSSProperties;
}
