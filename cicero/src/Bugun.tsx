import { useEffect, useRef } from 'react';
import { Begeni, type BegeniYaz } from './Begeni';
import { siradakiBolum } from './akis';
import { gorselSinifi } from './Diziler';
import { diziBasladi, diziOkunan, type Oneri } from './oneri';
import { konuRengi } from './renkler';
import { Resim } from './Resim';
import { Simge } from './simgeler';
import type { Dizi, Durum, Seri } from './tipler';

const GORULDU_MS = 1500;

type Props = {
  acik: boolean;
  durum: Durum;
  seriler: Seri[];
  diziler: Dizi[];
  oneriler: Oneri[];
  soruSayisi: number;
  siradaki?: Seri;
  onTekrar(): void;
  onAc(s: Seri): void;
  onDizi(d: Dizi): void;
  onBolum(id: string): void;
  onBegeni: BegeniYaz;
  onGoruldu(id: string): void;
  onDegistir(): void;
  onBasla(): void;
};

/** Her yeni girişin ilk ekranı: kaldığı dizi, kısa tekrar ve hep yenilenen öneriler. Altı doğrudan okumaya kayar. */
export function Bugun({ acik, durum, seriler, diziler, oneriler, soruSayisi, siradaki, onTekrar, onAc, onDizi, onBolum, onBegeni, onGoruldu, onDegistir, onBasla }: Props) {
  const serit = useRef<HTMLDivElement>(null);
  const son = (d: Dizi) => d.bolumler.reduce((t, b) => ((durum[b.id]?.basladi ?? '') > t ? durum[b.id].basladi! : t), '');
  const suren = diziler
    .filter((d) => diziBasladi(d, durum))
    .map((d) => ({ d, b: siradakiBolum(d, durum) }))
    .filter(({ b }) => b && seriler.some((s) => s.id === b.id))
    .sort((a, b) => son(b.d).localeCompare(son(a.d)))[0];
  const kimlikler = oneriler.map((o) => o.is.id).join();

  // Öneri, ekranda biraz durunca görülmüş sayılır; yandaki, kaydırılıp bakılmadıkça sayılmaz.
  useEffect(() => {
    const el = serit.current;
    if (!acik || !el) return;
    const z = new Map<Element, ReturnType<typeof setTimeout>>();
    const g = new IntersectionObserver(
      (l) => {
        for (const x of l) {
          clearTimeout(z.get(x.target));
          if (x.isIntersecting) z.set(x.target, setTimeout(() => onGoruldu((x.target as HTMLElement).dataset.id!), GORULDU_MS));
        }
      },
      { root: el, threshold: 0.7 },
    );
    for (const c of el.children) g.observe(c);
    return () => {
      g.disconnect();
      z.forEach(clearTimeout);
    };
  }, [acik, kimlikler, onGoruldu]);

  return (
    <div className="bugun-ic">
      <h1>Bugün</h1>
      {suren && (
        <button className="suren" style={konuRengi(suren.d.topic)} onClick={() => onBolum(suren.b!.id)}>
          <span className="suren-resim">
            <Resim kucuk gorsel={suren.d.kapak} className={gorselSinifi(suren.d.kapak)} />
          </span>
          <span className="suren-yazi">
            <small>
              {suren.d.title}, {suren.d.bolumler.indexOf(suren.b!) + 1}. bölüm
            </small>
            <b>{suren.b!.title}</b>
            <span className="ilerleme">
              <i style={{ width: `${(diziOkunan(suren.d, durum) / suren.d.bolumler.length) * 100}%` }} />
            </span>
          </span>
          {Simge.ileri}
        </button>
      )}
      {soruSayisi > 0 && (
        <button className="tekrar-cagri" onClick={onTekrar}>
          <span>
            <b>Aklında kaldı mı?</b>
            Okuduklarından {soruSayisi} kısa soru
          </span>
          {Simge.ileri}
        </button>
      )}
      <div className="bolum-basi">
        <h2>Senin için</h2>
        <button className="suzgec" onClick={onDegistir}>
          {Simge.yenile} Değiştir
        </button>
      </div>
      <div className="serit" ref={serit} key={oneriler[0]?.is.id}>
        {oneriler.map((o) => (
          <article key={o.is.id} data-id={o.is.id} className="oneri" style={konuRengi(o.is.topic)}>
            <button onClick={() => (o.tip === 'dizi' ? onDizi(o.is) : onAc(o.is))}>
              <span className="oneri-resim">
                <Resim gorsel={o.tip === 'dizi' ? o.is.kapak : o.is.cards[0].image} className={gorselSinifi(o.tip === 'dizi' ? o.is.kapak : o.is.cards[0].image)} />
              </span>
              <span className="oneri-yazi">
                <small>{o.tip === 'dizi' ? `Dizi, ${o.is.bolumler.length} bölüm` : o.is.topic}</small>
                <b>{o.is.title}</b>
                <span>{o.is.ozet ?? (o.tip === 'seri' ? o.is.cards[0].title : '')}</span>
              </span>
            </button>
            <Begeni sade id={o.is.id} ad={o.is.title} deger={durum[o.is.id]?.begeni} onBegeni={onBegeni} />
          </article>
        ))}
      </div>
      <button className="kaydir" onClick={onBasla}>
        {Simge.asagi} <span>{siradaki ? <>Kaydır, sıradaki: {siradaki.title}</> : 'Kaydırıp oku'}</span>
      </button>
    </div>
  );
}
