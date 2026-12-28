import { memo, useState } from 'react';
import { paragraflar } from './paragraf';
import { Resim } from './Resim';
import { Simge, Yuz } from './simgeler';
import type { Kart, Seri, Tepki } from './tipler';

const TEPKILER: { id: Tepki; ad: string }[] = [
  { id: 'sasirtti', ad: 'Şaşırttı' },
  { id: 'biliyordum', ad: 'Biliyordum' },
  { id: 'sikti', ad: 'Sıktı' },
];

/** Fotoğrafla renk alanı arasındaki kenar; seri içinde her kart başka biçimde. */
const KENARLAR = [
  'M0 12V7Q50 -5 100 7V12Z',
  'M0 12V1L100 9V12Z',
  'M0 12V6Q12.5 0 25 6T50 6T75 6T100 6V12Z',
  'M0 12V9H20V6H40V3H60V6H80V9H100V12Z',
  'M0 12V10L10 3L20 10L30 3L40 10L50 3L60 10L70 3L80 10L90 3L100 10V12Z',
  'M0 12V2Q50 14 100 2V12Z',
];

type Props = {
  seri: Seri;
  sira: number;
  tepki?: Tepki;
  siradaki?: string;
  yakin: boolean;
  onTepki(seri: Seri, kartId: string, t: Tepki): void;
  onBuyut(k: Kart): void;
};

/** Bütün kartların yazısı hep sayfadadır, böylece boylar değişmez; görsel yalnızca yakındakilerde yüklenir. */
export const KartEkrani = memo(function KartEkrani({ seri, sira, tepki, siradaki, yakin, onTepki, onBuyut }: Props) {
  const kart = seri.cards[sira];
  const [yuklendi, setYuklendi] = useState(false);
  const [patlama, setPatlama] = useState(0);
  const ilk = sira === 0;
  const son = sira === seri.cards.length - 1;

  const oran = (kart.image.width ?? 4) / (kart.image.height ?? 3);
  // Çizimler ve çok uzun görseller kırpılmasın diye sayfaya yapıştırılmış baskı gibi durur.
  const baski = kart.image.license === 'Özgün çizim' || oran > 1.9 || oran < 0.5;

  return (
    <>
      <button className={`resim${baski ? ' baski' : oran < 0.95 ? ' dikey' : ''}`} style={{ '--oran': oran.toFixed(3) } as React.CSSProperties} onClick={() => onBuyut(kart)} aria-label={`Görseli büyüt: ${kart.image.alt}`}>
        <Yuz />
        {yakin && (
          <Resim
            gorsel={kart.image}
            alt={kart.image.alt}
            className={yuklendi ? 'hazir' : ''}
            onHazir={() => setYuklendi(true)}
          />
        )}
      </button>
      <div className={`govde${ilk ? ' ilk' : ''}`}>
        <svg className="kenar" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
          <path d={KENARLAR[(sira + seri.id.length) % KENARLAR.length]} />
        </svg>
        {kart.image.credit && kart.image.credit !== 'Bilinmiyor' && <p className="kunye">{kart.image.credit}</p>}
        <div className="yazi">
          <h2>{kart.title}</h2>
          {paragraflar(kart.body).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {son && siradaki && (
          <p className="sirada">
            {Simge.asagi}
            <span>Sırada {siradaki.toLocaleLowerCase('tr')} var</span>
          </p>
        )}
        <div className="tepkiler" role="group" aria-label="Bu kart nasıldı?">
          {TEPKILER.map((t) => (
            <button
              key={t.id}
              aria-pressed={tepki === t.id}
              onClick={() => {
                navigator.vibrate?.(t.id === 'sasirtti' ? [10, 40, 18] : 10);
                if (t.id === 'sasirtti' && tepki !== t.id) setPatlama((n) => n + 1);
                onTepki(seri, kart.id, t.id);
              }}
            >
              {Simge[t.id]}
              {t.ad}
              {t.id === 'sasirtti' && patlama > 0 && (
                <span className="patlama" key={patlama} aria-hidden="true">
                  {Array.from({ length: 12 }, (_, i) => (
                    <i key={i} style={{ '--a': `${i * 30 + (i % 2) * 9}deg`, '--u': `${58 + (i % 3) * 20}px` } as React.CSSProperties} />
                  ))}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </>
  );
});
