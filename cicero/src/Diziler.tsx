import { Begeni, type BegeniYaz } from './Begeni';
import { siradakiBolum } from './akis';
import { okunanSayisi } from './HikayeKarti';
import { diziBasladi, diziOkunan } from './oneri';
import { konuRengi } from './renkler';
import { Resim } from './Resim';
import { Simge, Yuz } from './simgeler';
import type { Dizi, Durum, Gorsel, Seri } from './tipler';

export const gorselSinifi = (g: Gorsel) => ((g.width ?? 4) / (g.height ?? 3) < 0.95 ? 'dikey' : '');

/** Büyük eserlerin listesi: başlananlar üstte, son okunan en önde. */
export function Diziler({ diziler, durum, onAc }: { diziler: Dizi[]; durum: Durum; onAc(d: Dizi): void }) {
  const son = (d: Dizi) => d.bolumler.reduce((t, b) => (durum[b.id]?.basladi && durum[b.id].basladi! > t ? durum[b.id].basladi! : t), '');
  const suren = (d: Dizi) => diziBasladi(d, durum) && diziOkunan(d, durum) < d.bolumler.length;
  const sirali = [...diziler].sort((a, b) => Number(suren(b)) - Number(suren(a)) || son(b).localeCompare(son(a)) || (b.eklendi ?? '').localeCompare(a.eklendi ?? ''));
  return (
    <div className="ekran diziler">
      <h1>Diziler</h1>
      <p className="alt-baslik">Büyük eserler ve uzun hikâyeler, bölüm bölüm.</p>
      {sirali.map((d) => {
        const n = diziOkunan(d, durum);
        return (
          <button key={d.id} className="hikaye genis" style={konuRengi(d.topic)} onClick={() => onAc(d)}>
            <span className="kapak-resmi">
              <Resim gorsel={d.kapak} className={gorselSinifi(d.kapak)} lazy />
            </span>
            <span className="hikaye-yazi">
              <small>
                {d.topic}, {d.bolumler.length} bölüm
              </small>
              <b>{d.title}</b>
              {suren(d) ? (
                <span className="dizi-yol">
                  <span className="ilerleme">
                    <i style={{ width: `${(n / d.bolumler.length) * 100}%` }} />
                  </span>
                  {n} bölüm okundu
                </span>
              ) : (
                <span>{n ? 'Bitirdin' : d.ozet}</span>
              )}
            </span>
          </button>
        );
      })}
      {!diziler.length && (
        <div className="bos">
          <Yuz />
          <h2>İlk dizi yazılıyor</h2>
          <p>Hazır olunca burada kendiliğinden görünür.</p>
        </div>
      )}
    </div>
  );
}

type SayfaProps = { dizi: Dizi; seriler: Seri[]; durum: Durum; onBolum(id: string): void; onBegeni: BegeniYaz; onKapat(): void };

/** Dizinin kendi sayfası: kapak, özet ve bölümlerin zinciri. */
export function DiziSayfasi({ dizi, seriler, durum, onBolum, onBegeni, onKapat }: SayfaProps) {
  const siradaki = siradakiBolum(dizi, durum);
  const no = siradaki ? dizi.bolumler.indexOf(siradaki) : -1;
  const yazilan = (id: string) => seriler.find((s) => s.id === id);
  const basladi = diziBasladi(dizi, durum);
  return (
    <>
    <div className="ekran dizi-sayfa" style={konuRengi(dizi.topic)}>
      <header>
        <div className="dizi-kapak">
          <Resim gorsel={dizi.kapak} alt={dizi.kapak.alt} className={gorselSinifi(dizi.kapak)} />
          {dizi.kapak.credit && <p className="kunye">{dizi.kapak.credit}</p>}
        </div>
        <div className="dizi-ust">
          <small>
            {dizi.topic}, {dizi.bolumler.length} bölüm
          </small>
          <h1>{dizi.title}</h1>
          <p>{dizi.ozet}</p>
          <div className="dizi-eylem">
            {siradaki && yazilan(siradaki.id) ? (
              <button className="dugme" onClick={() => onBolum(siradaki.id)}>
                {basladi ? `Devam et, ${no + 1}. bölüm` : 'Okumaya başla'}
              </button>
            ) : (
              <p className="dizi-durum">{siradaki ? 'Sıradaki bölüm yazılıyor' : 'Diziyi bitirdin'}</p>
            )}
            <Begeni sade id={dizi.id} ad={dizi.title} deger={durum[dizi.id]?.begeni} onBegeni={onBegeni} />
          </div>
        </div>
      </header>
      <ol className="zincir">
        {dizi.bolumler.map((b, i) => {
          const s = yazilan(b.id);
          const k = durum[b.id];
          const bitti = !!k?.bitti;
          const okunan = s ? okunanSayisi(s, k) : 0;
          const hal = !s ? 'yakinda' : bitti ? 'bitti' : i === no ? 'simdi' : '';
          const alt = !s ? 'Hazırlanıyor' : bitti ? 'Okundu' : okunan ? `${okunan}/${s.cards.length} kart okundu` : i === no && basladi ? 'Buradasın' : `${s.cards.length} kart`;
          return (
            <li key={b.id} className={hal} aria-current={hal === 'simdi' ? 'step' : undefined}>
              <button disabled={!s} onClick={() => onBolum(b.id)}>
                <span className="halka">
                  {s ? <Resim gorsel={s.cards[0].image} className={gorselSinifi(s.cards[0].image)} lazy /> : <em>{i + 1}</em>}
                  {bitti && <span className="tik">{Simge.tamam}</span>}
                </span>
                <span className="halka-yazi">
                  <small>{i + 1}. bölüm</small>
                  <b>{b.title}</b>
                  <span>{alt}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
      <button className="ikon geri" onClick={onKapat} aria-label="Geri">
        {Simge.geri}
      </button>
    </>
  );
}
