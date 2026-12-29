import { useState } from 'react';
import { konuRengi } from './renkler';
import { Simge } from './simgeler';
import type { Dizi, Kisi, Seri } from './tipler';

/** Bu bölüme gelene kadar olanlar. Sonrası hiç gösterilmez, hikâyenin tadı kaçmaz. */
export const olanlar = (seriler: Seri[], seri: Seri) => seriler.filter((s) => s.dizi === seri.dizi && s.sira! < seri.sira! && s.olan).sort((a, b) => a.sira! - b.sira!);

/** Bu bölümde adı geçenler önce gelir; henüz çıkmamış kişi listede yoktur. */
export function kisiler(dizi: Dizi, seri: Seri): { burada: Kisi[]; once: Kisi[] } {
  let metin = seri.cards.map((k) => `${k.title} ${k.body}`).join(' ');
  const cikan = (dizi.kisiler ?? []).filter((k) => k.bolum <= seri.sira!);
  // Uzun ad önce aranır ve metinden düşer: "Henry Tudor" geçen yerde "Henry", "Konstantinopolis"te "Konstantin" bulunmuş sayılmaz.
  const gecen = new Set<Kisi>();
  for (const k of [...(dizi.kisiler ?? [])].sort((x, y) => y.ad.length - x.ad.length)) {
    const kalan = metin.replace(new RegExp(`(?<!\\p{L})${k.ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'gu'), ' ');
    if (kalan !== metin) gecen.add(k);
    metin = kalan;
  }
  const burada = cikan.filter((k) => gecen.has(k));
  return { burada, once: cikan.filter((k) => !burada.includes(k)) };
}

export const notuVar = (dizi: Dizi | undefined, seriler: Seri[], seri: Seri) => {
  if (!dizi) return false;
  const k = kisiler(dizi, seri);
  return k.burada.length + k.once.length > 0 || olanlar(seriler, seri).length > 0;
};

const Liste = ({ l }: { l: Kisi[] }) => (
  <dl>
    {l.map((k) => (
      <div key={k.ad}>
        <dt>{k.ad}</dt>
        <dd>{k.kim}</dd>
      </div>
    ))}
  </dl>
);

/** Uzun dizide ara verip dönen okur için: kim kimdi, en son ne olmuştu. */
export function KimKim({ dizi, seri, seriler, onKapat }: { dizi: Dizi; seri: Seri; seriler: Seri[]; onKapat(): void }) {
  const [hepsi, setHepsi] = useState(false);
  const olan = olanlar(seriler, seri);
  const { burada, once } = kisiler(dizi, seri);
  const gorunen = hepsi ? olan : olan.slice(-2);
  return (
    <div className="ortu perde" role="dialog" aria-modal="true" aria-label="Kim kim, ne oldu" onClick={onKapat}>
      <div className="cekmece" style={konuRengi(dizi.topic)} onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>{burada.length + once.length ? 'Kim kim?' : 'Buraya kadar'}</h2>
          <button className="ikon" onClick={onKapat} aria-label="Kapat">
            {Simge.kapat}
          </button>
        </header>
        <div className="cekmece-ic">
          {burada.length > 0 && <Liste l={burada} />}
          {olan.length > 0 && (
            <>
              {(burada.length > 0 || once.length > 0) && <h3>Buraya kadar</h3>}
              <ol className="olanlar">
                {gorunen.map((s) => (
                  <li key={s.id}>
                    <small>{s.sira}. bölüm</small>
                    {s.olan}
                  </li>
                ))}
              </ol>
              {gorunen.length < olan.length && (
                <button className="suzgec" onClick={() => setHepsi(true)}>
                  Baştan özetle
                </button>
              )}
            </>
          )}
          {once.length > 0 && (
            <>
              {(burada.length > 0 || olan.length > 0) && <h3>{burada.length ? 'Önceki bölümlerden' : 'Kişiler'}</h3>}
              <Liste l={once} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
