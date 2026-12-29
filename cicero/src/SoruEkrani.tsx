import { useState } from 'react';
import { Resim } from './Resim';
import type { Seri, SoruCevabi } from './tipler';

export function SoruEkrani({ seri, cevap, onCevap }: { seri: Seri; cevap?: SoruCevabi; onCevap(c: SoruCevabi): void }) {
  const [secim, setSecim] = useState<number | undefined>(cevap?.secim);
  const s = seri.question;
  const bitti = secim !== undefined;
  return (
    <div className="soru">
      <div className="soru-ust">
        <Resim gorsel={seri.cards[0].image} />
        <p>
          Kısa bir soru, birkaç gün önce okuduğun
          <b>{seri.title}</b>
        </p>
      </div>
      <h2>{s.text}</h2>
      <div className="siklar">
        {s.options.map((o, i) => (
          <button
            key={i}
            disabled={bitti}
            className={!bitti ? '' : i === s.answer ? 'dogru' : i === secim ? 'yanlis' : 'sonuk'}
            onClick={() => {
              setSecim(i);
              navigator.vibrate?.(i === s.answer ? [10, 40, 18] : 30);
              onCevap({ secim: i, dogru: i === s.answer, zaman: new Date().toISOString() });
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <div className="aciklama" aria-live="polite">
        {bitti && (
          <p>
            <b>{secim === s.answer ? 'Doğru.' : `Doğrusu: ${s.options[s.answer]}.`}</b> {s.explain}
          </p>
        )}
      </div>
    </div>
  );
}
