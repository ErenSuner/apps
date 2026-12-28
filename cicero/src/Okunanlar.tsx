import { kur, kurulabilir } from './kurulum';
import { konuRengi } from './renkler';
import { Resim } from './Resim';
import { Simge, Yuz } from './simgeler';
import type { Durum, Seri } from './tipler';

type Props = { seriler: Seri[]; durum: Durum; bekleyen: number; onAc(s: Seri): void; onKapat(): void };

export function Okunanlar({ seriler, durum, bekleyen, onAc, onKapat }: Props) {
  const okunan = seriler
    .filter((s) => durum[s.id]?.okunan.length)
    .sort((a, b) => ((durum[a.id].basladi ?? '') < (durum[b.id].basladi ?? '') ? 1 : -1));
  return (
    <div className="ortu okunanlar" role="dialog" aria-modal="true" aria-label="Okudukların">
      <header>
        <h2>Okudukların</h2>
        <button className="yuvarlak" onClick={onKapat} aria-label="Kapat">
          {Simge.kapat}
        </button>
      </header>
      <p className="ozet">Önünde {bekleyen} okunmamış kart var. Yenileri kendiliğinden eklenir.</p>
      {kurulabilir() && (
        <button className="kur" onClick={(e) => ((e.currentTarget.hidden = true), void kur())}>
          Ana ekrana ekle
        </button>
      )}
      {okunan.length ? (
        <ul>
          {okunan.map((s) => (
            <li key={s.id} style={konuRengi(s.topic)}>
              <button onClick={() => onAc(s)}>
                <Resim gorsel={s.cards[0].image} lazy />
                <span>
                  <b>{s.title}</b>
                  {s.topic}, {durum[s.id].okunan.length}/{s.cards.length} kart
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="bos">
          <Yuz />
          <p>Okuduğun seriler burada birikir, istediğin zaman geri dönersin.</p>
        </div>
      )}
    </div>
  );
}
