const PAPYON = 'M45.5 76 30.5 68.5 29.5 70V88L30.5 89.5 45.5 82H54.5L69.5 89.5 70.5 88V70L69.5 68.5 54.5 76Z';

const MUHUR = Array.from({ length: 16 }, (_, i) => [50 + 40 * Math.sin((i * Math.PI) / 8), 50 - 40 * Math.cos((i * Math.PI) / 8)]);

/** Uygulamanın yüzü: papyonlu, şaşırmış bir mühür. Ankara'daki uşak casus Cicero'dan geliyor. */
export function Yuz({ mutsuz = false }: { mutsuz?: boolean }) {
  return (
    <svg className="yuz" viewBox="0 0 100 100" aria-hidden="true">
      <g fill="currentColor">
        <circle cx="50" cy="50" r="42" />
        {MUHUR.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="9" />
        ))}
      </g>
      <g className="yuz-ic">
        <circle cx="38" cy="38" r="6" />
        <circle cx="62" cy="38" r="6" />
        {mutsuz ? <rect x="41" y="54" width="18" height="5" rx="2.5" /> : <ellipse cx="50" cy="56" rx="6" ry="7.5" />}
        <path d={PAPYON} />
      </g>
    </svg>
  );
}

const cizgi = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const Simge = {
  tamam: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="m4 12.8 5 5L20 6.6" />
    </svg>
  ),
  akis: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <rect className="dolgu" x="5" y="6.5" width="14" height="11" rx="2.5" />
      <path d="M8 3h8M8 21h8" />
    </svg>
  ),
  kesfet: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <circle className="dolgu" cx="12" cy="12" r="9" />
      <path className="ters" d="m15.6 8.4-2 5.2-5.2 2 2-5.2z" />
    </svg>
  ),
  kitaplik: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <rect className="dolgu" x="3.5" y="4" width="4.6" height="16" rx="1" />
      <rect className="dolgu" x="8.1" y="4" width="4.6" height="16" rx="1" />
      <path className="dolgu" d="m14.6 5.4 3.5-.9a.8.8 0 0 1 1 .6l3 12.9-4.4 1.1z" />
    </svg>
  ),
  diziler: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="M12 7.5v3M12 15.5v2" />
      <circle className="dolgu" cx="12" cy="4.8" r="2.8" />
      <circle className="dolgu" cx="12" cy="13" r="2.8" />
      <circle className="dolgu" cx="12" cy="20" r="2.2" />
    </svg>
  ),
  begen: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path className="dolgu" d="M7.5 10.5 11.6 3c1.6 0 2.7 1.3 2.4 2.9L13.3 9.5h5.2a2 2 0 0 1 2 2.4l-1.3 6.5a2 2 0 0 1-2 1.6H7.5z" />
      <path d="M3.5 10.5h4V20h-4z" />
    </svg>
  ),
  begenme: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path className="dolgu" d="M16.5 13.5 12.4 21c-1.6 0-2.7-1.3-2.4-2.9l.7-3.6H5.5a2 2 0 0 1-2-2.4l1.3-6.5a2 2 0 0 1 2-1.6h9.7z" />
      <path d="M20.5 13.5h-4V4h4z" />
    </svg>
  ),
  yenile: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4L19.5 9M19.5 4.5V9H15" />
    </svg>
  ),
  kisiler: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <circle cx="9" cy="8" r="3.6" />
      <path d="M2.8 19.5c.4-3.6 2.8-5.6 6.2-5.6s5.8 2 6.2 5.6M15.8 4.7a3.6 3.6 0 0 1 0 6.6M17.9 14.3c1.9.8 3.1 2.6 3.3 5.2" />
    </svg>
  ),
  ileri: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </svg>
  ),
  ara: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  ),
  geri: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="M20 12H5M11.5 5 4.5 12l7 7" />
    </svg>
  ),
  kapat: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" />
    </svg>
  ),
  asagi: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="M12 4v15M5.5 12.8 12 19.3l6.5-6.5" />
    </svg>
  ),
};
