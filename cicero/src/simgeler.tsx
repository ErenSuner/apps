/** Uygulamanın yüzü: şaşırmış yıldız. Bilerek harf içermez, ad değişince aynı kalır. */
export function Yuz({ mutsuz = false }: { mutsuz?: boolean }) {
  const uc = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 36 : 48;
    const a = (i / 24) * Math.PI * 2;
    return `${(50 + r * Math.sin(a)).toFixed(1)},${(50 - r * Math.cos(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <svg className="yuz" viewBox="0 0 100 100" aria-hidden="true">
      <polygon points={uc} fill="currentColor" strokeLinejoin="round" stroke="currentColor" strokeWidth="4" />
      <g className="yuz-ic">
        <circle cx="38" cy="43" r="6" />
        <circle cx="62" cy="43" r="6" />
        {mutsuz ? <rect x="40" y="61" width="20" height="5" rx="2.5" /> : <ellipse cx="50" cy="64" rx="7" ry="9" />}
      </g>
    </svg>
  );
}

const cizgi = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const Simge = {
  sasirtti: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3 8 8M16 16l2.7 2.7M18.7 5.3 16 8M8 16l-2.7 2.7" />
    </svg>
  ),
  biliyordum: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="m4 12.8 5 5L20 6.6" />
    </svg>
  ),
  sikti: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <path d="M4 6h9L4 18h9M16.5 10H21l-4.5 6H21" />
    </svg>
  ),
  liste: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...cizgi}>
      <rect x="4" y="4" width="11" height="14" rx="2" />
      <path d="M18.5 8.5v11a1.5 1.5 0 0 1-1.5 1.5H8.5" />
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
