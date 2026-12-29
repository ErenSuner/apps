import { Begeni, type BegeniYaz } from './Begeni';
import { siradakiBolum } from './akis';
import { okunanSayisi } from './HikayeKarti';
import { diziBasladi, diziOkunan } from './oneri';
import { notuVar } from './KimKim';
import { konuRengi } from './renkler';
import { Resim } from './Resim';
import { Simge, Yuz } from './simgeler';
import type { Dizi, Durum, Gorsel, Seri } from './tipler';

export const gorselSinifi = (g: Gorsel) => ((g.width ?? 4) / (g.height ?? 3) < 0.95 ? 'dikey' : '');

const COK = 5;

/** Raflar geniş tutulur; her konuya ayrı raf açılsa çoğunda tek dizi dururdu. */
const RAFLAR: [string, string[]][] = [
  ['Destanlar ve efsaneler', ['Destanlar', 'Mitoloji', 'Efsaneler', 'Masallar']],
  ['Tarih', ['Tarih', 'Atatürk ve Cumhuriyet', 'Siyaset tarihi']],
  ['Edebiyat ve sinema', ['Edebiyat', 'Film ve dizi dünyası', 'Dil ve kültür']],
  ['Din ve düşünce', ['Din ve kutsal metinler', 'Felsefe']],
  ['Bilim ve canlılar', ['Bilim', 'Doğa ve canlılar', 'İnsan vücudu', 'Beyin ve davranış', 'İcatlar ve teknoloji']],
  ['Sanat', ['Sanat', 'Müzik']],
];
const rafi = (konu: string) => RAFLAR.find(([, l]) => l.includes(konu))?.[0] ?? 'Başka diziler';

/** Bir dizinin kapağı: "genis" olunca tam enli, değilse ızgarada dik afiş. */
function DiziKarti({ dizi, durum, seriler, genis, onAc }: { dizi: Dizi; durum: Durum; seriler: Seri[]; genis: boolean; onAc(d: Dizi): void }) {
  const n = diziOkunan(dizi, durum);
  const toplam = dizi.bolumler.length;
  const hazir = dizi.bolumler.filter((b) => seriler.some((s) => s.id === b.id)).length;
  const suruyor = diziBasladi(dizi, durum) && n < toplam;
  return (
    <button className={`hikaye${genis ? ' genis' : ''}`} style={konuRengi(dizi.topic)} onClick={() => onAc(dizi)}>
      <span className="kapak-resmi">
        <Resim kucuk={!genis} gorsel={dizi.kapak} className={gorselSinifi(dizi.kapak)} lazy />
        {!genis && n > 0 && (
          <span className="ilerleme">
            <i style={{ width: `${(n / toplam) * 100}%` }} />
          </span>
        )}
      </span>
      <span className="hikaye-yazi">
        <small>{genis ? `${dizi.topic}, ${toplam} bölüm` : `${toplam} bölüm`}</small>
        <b>{dizi.title}</b>
        {genis &&
          (suruyor ? (
            <span className="dizi-yol">
              <span className="ilerleme">
                <i style={{ width: `${(n / toplam) * 100}%` }} />
              </span>
              {n ? `${n} bölüm okundu` : '1. bölümdesin'}
            </span>
          ) : (
            <span>{n ? 'Bitirdin' : dizi.ozet}</span>
          ))}
        {genis && hazir < toplam && !suruyor && <span className="hazir-sayi">Şimdilik {hazir} bölümü okunabiliyor</span>}
      </span>
    </button>
  );
}

/** Büyük eserlerin listesi: başlananlar üstte. Çoğalınca öbürleri konularına göre raflara dizilir. */
export function Diziler({ diziler, seriler, durum, onAc }: { diziler: Dizi[]; seriler: Seri[]; durum: Durum; onAc(d: Dizi): void }) {
  const son = (d: Dizi) => d.bolumler.reduce((t, b) => ((durum[b.id]?.basladi ?? '') > t ? durum[b.id].basladi! : t), '');
  const suren = diziler.filter((d) => diziBasladi(d, durum) && diziOkunan(d, durum) < d.bolumler.length).sort((a, b) => son(b).localeCompare(son(a)));
  const kalan = diziler
    .filter((d) => !suren.includes(d))
    .sort((a, b) => Number(!!son(a)) - Number(!!son(b)) || (durum[b.id]?.begeni ?? 0) - (durum[a.id]?.begeni ?? 0) || (b.eklendi ?? '').localeCompare(a.eklendi ?? ''));
  const cok = diziler.length > COK;
  const buyuk = cok ? [...suren.slice(0, 1), ...(suren.length ? [] : kalan.slice(0, 1))] : [...suren, ...kalan];
  const raftaki = [...suren, ...kalan].filter((d) => !buyuk.includes(d));
  const raflar = new Map<string, Dizi[]>();
  for (const d of raftaki) {
    const ad = suren.includes(d) ? 'Devam ettiklerin' : rafi(d.topic);
    raflar.set(ad, [...(raflar.get(ad) ?? []), d]);
  }
  const kart = (d: Dizi, genis: boolean) => <DiziKarti key={d.id} dizi={d} durum={durum} seriler={seriler} genis={genis} onAc={onAc} />;
  return (
    <div className="ekran diziler">
      <h1>Diziler</h1>
      <p className="alt-baslik">Büyük eserler ve uzun hikâyeler, bölüm bölüm.</p>
      {buyuk.map((d) => kart(d, true))}
      {[...raflar].map(([ad, l]) => (
        <section key={ad} className="raf">
          <h2>{ad}</h2>
          <div className="raf-ic">{l.map((d) => kart(d, false))}</div>
        </section>
      ))}
      {!diziler.length && (
        <div className="bos">
          <Yuz />
          <h2>Diziler birazdan burada</h2>
          <p>İnternete bağlanınca kendiliğinden gelirler.</p>
        </div>
      )}
    </div>
  );
}

type SayfaProps = { dizi: Dizi; seriler: Seri[]; durum: Durum; onBolum(id: string): void; onBegeni: BegeniYaz; onNot(s: Seri): void; onKapat(): void };

/** Dizinin kendi sayfası: kapak, özet ve bölümlerin zinciri. */
export function DiziSayfasi({ dizi, seriler, durum, onBolum, onBegeni, onNot, onKapat }: SayfaProps) {
  const siradaki = siradakiBolum(dizi, durum);
  const no = siradaki ? dizi.bolumler.indexOf(siradaki) : -1;
  const yazilan = (id: string) => seriler.find((s) => s.id === id);
  const basladi = diziBasladi(dizi, durum);
  // Bitiren okura son bölüm kadarı, sürdürene sıradaki bölüme kadarı hatırlatılır.
  const notlu = basladi ? yazilan((siradaki ?? dizi.bolumler.at(-1)!).id) : undefined;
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
          {notlu && notuVar(dizi, seriler, notlu) && (
            <button className="kim-kim" onClick={() => onNot(notlu)}>
              {Simge.kisiler} Kim kim, ne olmuştu?
            </button>
          )}
        </div>
      </header>
      <ol className="zincir">
        {dizi.bolumler.map((b, i) => {
          const s = yazilan(b.id);
          const k = durum[b.id];
          const bitti = !!k?.bitti;
          const okunan = s ? okunanSayisi(s, k) : 0;
          const hal = !s ? 'yakinda' : bitti ? 'bitti' : i === no ? 'simdi' : '';
          const alt = !s ? 'Hazırlanıyor' : bitti ? (s.olan ?? 'Okundu') : okunan ? `${okunan}/${s.cards.length} kart okundu` : i === no && basladi ? 'Buradasın' : `${s.cards.length} kart`;
          return (
            <li key={b.id} className={hal} aria-current={hal === 'simdi' ? 'step' : undefined}>
              <button disabled={!s} onClick={() => onBolum(b.id)}>
                <span className="halka">
                  {s ? <Resim kucuk gorsel={s.cards[0].image} className={gorselSinifi(s.cards[0].image)} lazy /> : <em>{i + 1}</em>}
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
