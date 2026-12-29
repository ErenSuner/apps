import { konuRengi } from './renkler';
import { Resim } from './Resim';
import { Simge } from './simgeler';
import type { Gorsel, Kayit, Seri } from './tipler';

export const okunanSayisi = (s: Seri, k?: Kayit) => (k ? s.cards.filter((c) => k.okunan.includes(c.id)).length : 0);

function Ilerleme({ seri, kayit }: { seri: Seri; kayit?: Kayit }) {
  const n = okunanSayisi(seri, kayit);
  if (!n) return null;
  if (n === seri.cards.length)
    return (
      <span className="bitmis" role="img" aria-label="Okundu">
        {Simge.tamam}
      </span>
    );
  return (
    <span className="ilerleme" role="img" aria-label={`${n}/${seri.cards.length} kart okundu`}>
      <i style={{ width: `${(n / seri.cards.length) * 100}%` }} />
    </span>
  );
}

const kapakSinifi = (s: Seri) => {
  const i = s.cards[0].image;
  const oran = (i.width ?? 4) / (i.height ?? 3);
  return i.license === 'Özgün çizim' ? 'cizim' : oran < 0.95 ? 'dikey' : '';
};

const yeniMi = (s: Seri, k?: Kayit) => !!s.eklendi && !k?.basladi && Date.now() - Date.parse(s.eklendi) < 7 * 86_400_000;

/** Fotoğraflı kapak: ızgarada küçük, "genis" olunca başlığı fotoğrafın üstünde. */
export function HikayeKarti({ seri, kayit, genis = false, onAc }: { seri: Seri; kayit?: Kayit; genis?: boolean; onAc(): void }) {
  return (
    <button className={`hikaye${genis ? ' genis' : ''}`} style={konuRengi(seri.topic)} onClick={onAc}>
      <span className="kapak-resmi">
        <Resim kucuk={!genis} gorsel={seri.cards[0].image} className={kapakSinifi(seri)} lazy />
        <Ilerleme seri={seri} kayit={kayit} />
      </span>
      {yeniMi(seri, kayit) && <span className="yeni">Yeni</span>}
      <span className="hikaye-yazi">
        <small>{genis ? `Bugünün hikâyesi, ${seri.topic.toLocaleLowerCase('tr')}` : seri.topic}</small>
        <b>{seri.title}</b>
        {genis && <span>{seri.ozet ?? seri.cards[0].title}</span>}
      </span>
    </button>
  );
}

type SatirProps = { konu: string; etiket?: string; baslik: string; alt: string; gorsel: Gorsel; /** 0-1 arası; verilmezse çubuk çizilmez. */ oran?: number; onAc(): void };

/** Liste satırı: küçük resim, başlık, altında bir satır bilgi. Hikâye, bölüm ve dizi için aynıdır. */
export function Satir({ konu, etiket = konu, baslik, alt, gorsel, oran, onAc }: SatirProps) {
  return (
    <li style={konuRengi(konu)}>
      <button className="satir" onClick={onAc}>
        <span className="kapak-resmi">
          <Resim kucuk gorsel={gorsel} lazy className={(gorsel.width ?? 4) / (gorsel.height ?? 3) < 0.95 ? 'dikey' : ''} />
        </span>
        <span className="hikaye-yazi">
          <small>{etiket}</small>
          <b>{baslik}</b>
          <span>{alt}</span>
          {oran !== undefined && (
            <span className="ilerleme">
              <i style={{ width: `${oran * 100}%` }} />
            </span>
          )}
        </span>
      </button>
    </li>
  );
}
