import { useState } from 'react';
import { bittiMi } from './akis';
import { gorunum, gorunumSec, yaziBoyu, yaziBoyuSec, type Gorunum, type YaziBoyu } from './gorunum';
import { okunanSayisi, Satir } from './HikayeKarti';
import { kur, kurulabilir } from './kurulum';
import { diziBasladi, diziOkunan } from './oneri';
import { Simge, Yuz } from './simgeler';
import { hatirlanan } from './tekrar';
import type { Dizi, Durum, Gorsel, Seri } from './tipler';

type Props = { seriler: Seri[]; diziler: Dizi[]; durum: Durum; soruSayisi: number; onAc(s: Seri): void; onDizi(d: Dizi): void; onTekrar(): void; onKesfet(): void };
type Raf = 'yarim' | 'biten' | 'begenilen';

const GORUNUMLER: [Gorunum, string][] = [['sistem', 'Telefona uy'], ['light', 'Açık'], ['dark', 'Koyu']];
const BOYLAR: [YaziBoyu, string][] = [['kucuk', 'Küçük'], ['normal', 'Normal'], ['buyuk', 'Büyük']];

type RafSatiri = { id: string; an: string; konu: string; etiket: string; baslik: string; gorsel: Gorsel; alt: string; oran?: number; ac(): void };

export function Kitaplik({ seriler, diziler, durum, soruSayisi, onAc, onDizi, onTekrar, onKesfet }: Props) {
  const kayit = (id: string) => durum[id];
  const sonAn = (id: string) => kayit(id)?.bitti ?? kayit(id)?.basladi ?? '';
  const seriSatiri = (s: Seri): RafSatiri => {
    const n = okunanSayisi(s, kayit(s.id));
    const yarim = n > 0 && !bittiMi(s, durum);
    return { id: s.id, an: sonAn(s.id), konu: s.topic, etiket: s.topic, baslik: s.title, gorsel: s.cards[0].image, alt: yarim ? `${n}/${s.cards.length} kart okundu` : `${s.cards.length} kart`, oran: yarim ? n / s.cards.length : undefined, ac: () => onAc(s) };
  };
  const diziSatiri = (d: Dizi): RafSatiri => {
    const n = diziOkunan(d, durum);
    const yarim = diziBasladi(d, durum) && n < d.bolumler.length;
    return { id: d.id, an: d.bolumler.reduce((t, b) => (sonAn(b.id) > t ? sonAn(b.id) : t), ''), konu: d.topic, etiket: 'Dizi', baslik: d.title, gorsel: d.kapak, alt: yarim ? `${n}/${d.bolumler.length} bölüm okundu` : `${d.bolumler.length} bölüm`, oran: yarim ? n / d.bolumler.length : undefined, ac: () => onDizi(d) };
  };
  const kisa = seriler.filter((s) => !s.dizi);
  const okunan = seriler.filter((s) => okunanSayisi(s, kayit(s.id)));
  const yeniOnce = (l: RafSatiri[]) => l.sort((a, b) => b.an.localeCompare(a.an));
  const satirlar: Record<Raf, RafSatiri[]> = {
    yarim: yeniOnce([...diziler.filter((d) => diziBasladi(d, durum) && diziOkunan(d, durum) < d.bolumler.length).map(diziSatiri), ...kisa.filter((s) => okunan.includes(s) && !bittiMi(s, durum)).map(seriSatiri)]),
    biten: yeniOnce([...diziler.filter((d) => diziOkunan(d, durum) === d.bolumler.length).map(diziSatiri), ...kisa.filter((s) => okunan.includes(s) && bittiMi(s, durum)).map(seriSatiri)]),
    begenilen: yeniOnce([...diziler.filter((d) => kayit(d.id)?.begeni === 1).map(diziSatiri), ...kisa.filter((s) => kayit(s.id)?.begeni === 1).map(seriSatiri)]),
  };
  const [secim, setRaf] = useState<Raf | null>(null);
  const [tema, setTema] = useState(gorunum);
  const [boy, setBoy] = useState(yaziBoyu);
  const [kurulur, setKurulur] = useState(kurulabilir);
  const raf = secim ?? (satirlar.yarim.length ? 'yarim' : 'biten');
  const kart = okunan.reduce((t, s) => t + okunanSayisi(s, kayit(s.id)), 0);

  const raflar: [Raf, string][] = [['yarim', 'Yarım kalan'], ['biten', 'Bitirdiğim'], ['begenilen', 'Beğendiğim']];
  const BOS: Record<Raf, string> = {
    yarim: 'Yarım kalan bir şey yok.',
    biten: 'Bitirdiğin hikâye ve diziler burada durur.',
    begenilen: 'Beğendim dediklerin burada toplanır.',
  };

  return (
    <div className="ekran">
      <h1>Kitaplığım</h1>
      <dl className="ozet">
        <div>
          <dd>{okunan.filter((s) => bittiMi(s, durum)).length}</dd>
          <dt>biten hikâye ve bölüm</dt>
        </div>
        <div>
          <dd>{kart}</dd>
          <dt>okunan kart</dt>
        </div>
        <div>
          <dd>{hatirlanan(durum)}</dd>
          <dt>aklında kalan bilgi</dt>
        </div>
      </dl>
      {soruSayisi > 0 && (
        <button className="tekrar-cagri" onClick={onTekrar}>
          <span>
            <b>Aklında kaldı mı?</b>
            Okuduklarından {soruSayisi} kısa soru
          </span>
          {Simge.ileri}
        </button>
      )}

      <div className="sekme-sec" role="group" aria-label="Raflar">
        {raflar.map(([id, ad]) => (
          <button key={id} aria-pressed={raf === id} onClick={() => setRaf(id)}>
            {ad}
            {satirlar[id].length > 0 && <small>{satirlar[id].length}</small>}
          </button>
        ))}
      </div>

      {satirlar[raf].length ? (
        <ul className="liste">
          {satirlar[raf].map(({ id, an: _, ac, ...x }) => (
            <Satir key={id} {...x} onAc={ac} />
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
      <h2 className="ayar-basi">Yazı boyu</h2>
      <div className="sekme-sec" role="group" aria-label="Yazı boyu">
        {BOYLAR.map(([id, ad]) => (
          <button key={id} aria-pressed={boy === id} onClick={() => (yaziBoyuSec(id), setBoy(id))}>
            {ad}
          </button>
        ))}
      </div>
      <p className="yazi-ornek">Kartların yazısı bu boyda görünür.</p>
      {kurulur && (
        <button className="dugme kur" onClick={() => (setKurulur(false), void kur())}>
          Ana ekrana ekle
        </button>
      )}
      {!__CLAUDE__ && <p className="not">Okudukların, işaretlerin ve kısa soruların sonucu, yeni hikâyeler yazılırken bakılsın diye herkese kapalı bir depoya da kaydedilir.</p>}
    </div>
  );
}
