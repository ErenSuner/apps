import { memo, useState } from 'react';
import { paragraflar } from './paragraf';
import { Resim } from './Resim';
import { Begeni, type BegeniYaz } from './Begeni';
import { Simge, Yuz } from './simgeler';
import type { Kart, Seri } from './tipler';

type Props = {
  seri: Seri;
  sira: number;
  /** Bölümse dizinin adı; işaret bütün diziye verilir. */
  diziAdi?: string;
  begeni?: 1 | -1;
  yakin: boolean;
  /** Sol üstte geri düğmesi var; etiket ona yer bırakır. */
  geri?: boolean;
  /** Sağ üstte "Kim kim?" düğmesi var. */
  not?: boolean;
  onBegeni: BegeniYaz;
  /** Akışta: beğenilmeyen hikâyenin kalanını atlar. */
  onAtla?(seri: Seri): void;
  onBuyut(k: Kart): void;
};

/** Yazı hep sayfadadır, böylece kart boyu okurken değişmez; görsel yalnızca yakındakilerde yüklenir. */
export const KartEkrani = memo(function KartEkrani({ seri, sira, diziAdi, begeni, yakin, geri, not, onBegeni, onAtla, onBuyut }: Props) {
  const kart = seri.cards[sira];
  const [yuklendi, setYuklendi] = useState(false);
  const son = sira === seri.cards.length - 1;
  const atlanir = !!onAtla && !son && begeni === -1;

  const oran = (kart.image.width ?? 4) / (kart.image.height ?? 3);
  // Haritalar, çizimler ve çok uzun görseller kırpılmasın diye sayfaya yapıştırılmış baskı gibi durur.
  const baski = kart.image.tam || kart.image.license === 'Özgün çizim' || oran > 1.9 || oran < 0.5;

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
      <p className={`ust${geri ? ' geriyle' : ''}${not ? ' notla' : ''}`}>
        <b>{seri.title}</b>
        <span className="noktalar" role="img" aria-label={`Kart ${sira + 1}, toplam ${seri.cards.length}`}>
          {seri.cards.map((k, i) => (
            <i key={k.id} className={i === sira ? 'burada' : i < sira ? 'gecti' : ''} />
          ))}
        </span>
      </p>
      <div className="govde">
        {kart.image.credit && kart.image.credit !== 'Bilinmiyor' && <p className="kunye">{kart.image.credit}</p>}
        <div className="yazi">
          {sira === 0 && (
            <p className="acilis-etiketi">
              <b>{diziAdi ?? seri.topic}</b> {seri.dizi ? `${seri.sira}. bölüm, ${seri.cards.length} kart` : `${seri.cards.length} kartlık hikâye`}
            </p>
          )}
          <h2>{kart.title}</h2>
          {paragraflar(kart.body).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {son && <p className="sonu">{seri.dizi ? 'Bölümün sonu' : 'Hikâyenin sonu'}</p>}
        <div className="hikaye-alt">
          {atlanir && (
            <button className="atla" onClick={() => onAtla?.(seri)}>
              Bu hikâyeyi geç {Simge.asagi}
            </button>
          )}
          <Begeni sade={!son} id={seri.dizi ?? seri.id} ad={diziAdi ?? seri.title} deger={begeni} onBegeni={onBegeni} />
        </div>
      </div>
    </>
  );
});
