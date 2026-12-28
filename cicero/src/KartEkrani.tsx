import { useLayoutEffect, useRef, useState } from 'react';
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
  siradaki?: Seri;
  onTepki(t: Tepki): void;
  onBuyut(k: Kart): void;
};

export function KartEkrani({ seri, sira, tepki, siradaki, onTepki, onBuyut }: Props) {
  const kart = seri.cards[sira];
  const govde = useRef<HTMLDivElement>(null);
  const [baski, setBaski] = useState(false);
  const [yuklendi, setYuklendi] = useState(false);
  const [patlama, setPatlama] = useState(0);
  const ilk = sira === 0;
  const son = sira === seri.cards.length - 1;

  // Metin küçük ekrana sığmazsa punto kademeli iner; kart hiçbir zaman içten kaymaz.
  useLayoutEffect(() => {
    const el = govde.current;
    if (!el) return;
    const sigdir = () => {
      const ekran = el.parentElement!;
      for (let o = 1.08; o >= 0.74; o -= 0.04) {
        el.style.setProperty('--olcek', o.toFixed(2));
        if (el.offsetHeight <= ekran.clientHeight * (ekran.clientHeight < 700 ? 0.72 : 0.65)) break;
      }
    };
    sigdir();
    document.fonts?.ready.then(sigdir);
    const g = new ResizeObserver(sigdir);
    g.observe(el.parentElement!);
    return () => g.disconnect();
  }, [kart.id]);

  return (
    <>
      <button className={`resim${baski ? ' baski' : ''}`} onClick={() => onBuyut(kart)} aria-label={`Görseli büyüt: ${kart.image.alt}`}>
        <Yuz />
        <Resim
          gorsel={kart.image}
          alt={kart.image.alt}
          className={yuklendi ? 'hazir' : ''}
          onHazir={(img) => {
            // Çok yatay görseller kırpılmasın diye sayfaya yapıştırılmış baskı gibi durur.
            setBaski(img.naturalWidth / img.naturalHeight > 1.62);
            setYuklendi(true);
          }}
        />
      </button>
      <div className={`govde${ilk ? ' ilk' : ''}`} ref={govde}>
        <svg className="kenar" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
          <path d={KENARLAR[(sira + seri.id.length) % KENARLAR.length]} />
        </svg>
        {kart.image.credit && kart.image.credit !== 'Bilinmiyor' && <p className="kunye">{kart.image.credit}</p>}
        <div className="yazi">
          <h2>{kart.title}</h2>
          {kart.body.split(/\n+/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {son && siradaki && (
          <p className="sirada">
            {Simge.asagi}
            <span>Sırada {siradaki.topic.toLocaleLowerCase('tr')} var</span>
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
                onTepki(t.id);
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
}
