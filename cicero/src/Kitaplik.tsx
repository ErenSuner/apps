import { useState } from 'react';
import { bittiMi } from './akis';
import { gorunum, gorunumSec, type Gorunum } from './gorunum';
import { HikayeSatiri, okunanSayisi } from './HikayeKarti';
import { kur, kurulabilir } from './kurulum';
import { Yuz } from './simgeler';
import type { Durum, Seri } from './tipler';

type Props = { seriler: Seri[]; durum: Durum; onAc(s: Seri, kart?: number): void; onKesfet(): void };
type Raf = 'yarim' | 'biten' | 'sasirtan';

const GORUNUMLER: [Gorunum, string][] = [['sistem', 'Telefona uy'], ['light', 'Açık'], ['dark', 'Koyu']];

export function Kitaplik({ seriler, durum, onAc, onKesfet }: Props) {
  const okunan = seriler
    .filter((s) => okunanSayisi(s, durum[s.id]))
    .sort((a, b) => ((durum[a.id].bitti ?? durum[a.id].basladi ?? '') < (durum[b.id].bitti ?? durum[b.id].basladi ?? '') ? 1 : -1));
  const biten = okunan.filter((s) => bittiMi(s, durum));
  const yarim = okunan.filter((s) => !bittiMi(s, durum));
  const sasirtan = okunan.flatMap((s) => s.cards.map((k, i) => ({ s, k, i })).filter(({ k }) => durum[s.id].tepki[k.id] === 'sasirtti'));
  const [secim, setRaf] = useState<Raf | null>(null);
  const [tema, setTema] = useState(gorunum);
  const [kurulur, setKurulur] = useState(kurulabilir);
  const raf = secim ?? (yarim.length ? 'yarim' : 'biten');
  const kart = okunan.reduce((t, s) => t + okunanSayisi(s, durum[s.id]), 0);
  const cevaplar = okunan.map((s) => durum[s.id].soru).filter((c) => c !== undefined);

  const raflar: [Raf, string, number][] = [['yarim', 'Yarım kalan', yarim.length], ['biten', 'Bitirdiğim', biten.length], ['sasirtan', 'Şaşırtan', sasirtan.length]];
  const BOS: Record<Raf, string> = {
    yarim: 'Yarım kalan hikâyen yok.',
    biten: 'Bitirdiğin hikâyeler burada durur.',
    sasirtan: '“Şaşırttı” dediğin kartlar burada toplanır.',
  };

  return (
    <div className="ekran">
      <h1>Kitaplığım</h1>
      <dl className="ozet">
        <div>
          <dd>{biten.length}</dd>
          <dt>biten hikâye</dt>
        </div>
        <div>
          <dd>{kart}</dd>
          <dt>okunan kart</dt>
        </div>
        <div>
          <dd>{cevaplar.length ? `${cevaplar.filter((c) => c.dogru).length}/${cevaplar.length}` : '0'}</dd>
          <dt>doğru hatırlanan</dt>
        </div>
      </dl>

      <div className="sekme-sec" role="group" aria-label="Raflar">
        {raflar.map(([id, ad, n]) => (
          <button key={id} aria-pressed={raf === id} onClick={() => setRaf(id)}>
            {ad}
            {n > 0 && <small>{n}</small>}
          </button>
        ))}
      </div>

      {raf === 'sasirtan' && sasirtan.length > 0 ? (
        <ul className="liste">
          {sasirtan.map(({ s, k, i }) => (
            <HikayeSatiri key={k.id} seri={s} gorsel={k.image} alt={k.title} onAc={() => onAc(s, i)} />
          ))}
        </ul>
      ) : raf !== 'sasirtan' && (raf === 'yarim' ? yarim : biten).length > 0 ? (
        <ul className="liste">
          {(raf === 'yarim' ? yarim : biten).map((s) => (
            <HikayeSatiri
              key={s.id}
              seri={s}
              kayit={raf === 'yarim' ? durum[s.id] : undefined}
              alt={raf === 'yarim' ? `${okunanSayisi(s, durum[s.id])}/${s.cards.length} kart okundu` : `${s.cards.length} kart`}
              onAc={() => onAc(s)}
            />
          ))}
        </ul>
      ) : (
        <div className="bos">
          <Yuz />
          <p>{BOS[raf]}</p>
          <button className="dugme" onClick={onKesfet}>
            Keşfet'e bak
          </button>
        </div>
      )}

      <h2 className="ayar-basi">Görünüm</h2>
      <div className="sekme-sec" role="group" aria-label="Görünüm">
        {GORUNUMLER.map(([id, ad]) => (
          <button key={id} aria-pressed={tema === id} onClick={() => (gorunumSec(id), setTema(id))}>
            {ad}
          </button>
        ))}
      </div>
      {kurulur && (
        <button className="dugme kur" onClick={() => (setKurulur(false), void kur())}>
          Ana ekrana ekle
        </button>
      )}
      {!__CLAUDE__ && <p className="not">Okuduğun kartlar ve tepkilerin, yeni hikâyeler yazılırken bakılsın diye herkese kapalı bir depoya da kaydedilir.</p>}
    </div>
  );
}
