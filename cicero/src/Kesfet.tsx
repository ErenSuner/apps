import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ara, dizinle, eslesir } from './ara';
import { bittiMi } from './akis';
import { HikayeKarti, Satir } from './HikayeKarti';
import { rafi } from './raflar';
import { konuRengi } from './renkler';
import { Simge, Yuz } from './simgeler';
import type { Dizi, Durum, Seri } from './tipler';

type Props = { seriler: Seri[]; diziler: Dizi[]; durum: Durum; gunun?: Seri; onAc(s: Seri, kart?: number): void; onDizi(d: Dizi): void };

const PARCA = 24;

export function Kesfet({ seriler, diziler, durum, gunun, onAc, onDizi }: Props) {
  const [sorgu, setSorgu] = useState('');
  const [konu, setKonu] = useState<string | null>(null);
  const [okunmamis, setOkunmamis] = useState(false);
  const ekran = useRef<HTMLDivElement>(null);
  const giris = useRef<HTMLInputElement>(null);
  const aranan = useDeferredValue(sorgu.trim());

  const araniyor = !!aranan;
  const dizin = useMemo(() => (araniyor ? dizinle(seriler) : []), [seriler, araniyor]);
  const sonuclar = useMemo(() => ara(dizin, aranan), [dizin, aranan]);
  const bulunanDiziler = aranan ? diziler.filter((d) => eslesir(aranan, `${d.title} ${d.topic} ${(d.etiket ?? []).join(' ')}`)) : [];
  const kisa = useMemo(() => seriler.filter((s) => !s.dizi), [seriler]);
  const konular = useMemo(() => {
    const say = new Map<string, Map<string, number>>();
    for (const s of kisa) {
      const raf = say.get(rafi(s.topic)) ?? new Map<string, number>();
      say.set(rafi(s.topic), raf.set(s.topic, (raf.get(s.topic) ?? 0) + 1));
    }
    // Rafın rengi, içinde en çok geçen konunun rengidir.
    return [...say]
      .map(([ad, raf]) => ({ ad, n: [...raf.values()].reduce((t, x) => t + x, 0), renk: [...raf].sort((a, b) => b[1] - a[1])[0][0] }))
      .sort((a, b) => b.n - a.n || a.ad.localeCompare(b.ad, 'tr'));
  }, [kisa]);

  const secili = konu && konular.some((k) => k.ad === konu) ? konu : null;
  const liste = kisa.filter((s) => (!secili || rafi(s.topic) === secili) && (!okunmamis || !bittiMi(s, durum)));
  liste.sort((a, b) => (b.eklendi ?? '').localeCompare(a.eklendi ?? '')); // son yazılanlar önde
  const oneCikan = !secili && gunun && liste.includes(gunun) ? gunun : undefined;
  /** Yüzlerce kapak birden çizilmesin: sona yaklaştıkça uzar. */
  const [sinir, setSinir] = useState(PARCA);
  const uzat = () => {
    const e = ekran.current!;
    if (e.scrollHeight - e.scrollTop < e.clientHeight * 3) setSinir((n) => (n < liste.length ? n + PARCA : n));
  };
  const sec = (k: string | null) => {
    setSinir(PARCA);
    setKonu(k);
    ekran.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="ekran" ref={ekran} onScroll={uzat}>
      <h1>Keşfet</h1>
      <div className="arama-kutusu">
        <label className="arama">
          {Simge.ara}
          <input
            ref={giris}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Hikâye, dizi ya da konu ara"
            aria-label="Hikâyelerde ara"
            value={sorgu}
            onChange={(e) => setSorgu(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
          {sorgu && (
            <button className="ikon" onClick={() => (setSorgu(''), giris.current?.focus())} aria-label="Aramayı temizle">
              {Simge.kapat}
            </button>
          )}
        </label>
      </div>

      {aranan ? (
        sonuclar.length + bulunanDiziler.length ? (
          <>
            <p className="sayi" aria-live="polite">
              {sonuclar.length + bulunanDiziler.length} sonuç
            </p>
            <ul className="liste">
              {bulunanDiziler.map((d) => (
                <Satir key={d.id} konu={d.topic} etiket={`Dizi, ${d.bolumler.length} bölüm`} baslik={d.title} gorsel={d.kapak} alt={d.ozet} onAc={() => onDizi(d)} />
              ))}
              {sonuclar.map(({ seri, kart }) => (
                <Satir
                  key={seri.id}
                  konu={seri.topic}
                  etiket={seri.dizi ? `${diziler.find((d) => d.id === seri.dizi)?.title ?? seri.topic}, ${seri.sira}. bölüm` : seri.topic}
                  baslik={seri.title}
                  gorsel={seri.cards[0].image}
                  alt={kart === undefined ? seri.cards[0].title : `${kart + 1}. kart: ${seri.cards[kart].title}`}
                  onAc={() => onAc(seri, kart)}
                />
              ))}
            </ul>
          </>
        ) : (
          <div className="bos">
            <Yuz mutsuz />
            <h2>Bununla ilgili hikâye yok</h2>
            <p>“{aranan}” hiçbir hikâyede geçmiyor. Daha kısa bir kelime işe yarayabilir.</p>
          </div>
        )
      ) : (
        <>
          <div className="konular" role="group" aria-label="Konular">
            <button aria-pressed={!secili} onClick={() => sec(null)}>
              Tümü
            </button>
            {konular.map(({ ad, n, renk }) => (
              <button key={ad} style={konuRengi(renk)} aria-pressed={secili === ad} onClick={() => sec(secili === ad ? null : ad)}>
                <i />
                {ad} <small>{n}</small>
              </button>
            ))}
          </div>
          {oneCikan && <HikayeKarti genis seri={oneCikan} kayit={durum[oneCikan.id]} onAc={() => onAc(oneCikan)} />}
          <div className="bolum-basi">
            <h2>{secili ?? 'Bütün hikâyeler'}</h2>
            <button className="suzgec" aria-pressed={okunmamis} onClick={() => setOkunmamis(!okunmamis)}>
              Okumadıklarım
            </button>
          </div>
          {liste.length ? (
            <div className="izgara">
              {liste
                .filter((s) => s !== oneCikan)
                .slice(0, sinir)
                .map((s) => (
                  <HikayeKarti key={s.id} seri={s} kayit={durum[s.id]} onAc={() => onAc(s)} />
                ))}
            </div>
          ) : (
            <div className="bos">
              <Yuz />
              <h2>Burada okumadığın kalmadı</h2>
              <p>Yenileri gelince görünür.</p>
              <button className="dugme" onClick={() => setOkunmamis(false)}>
                Hepsini göster
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
