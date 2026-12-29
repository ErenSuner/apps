import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ara, dizinle } from './ara';
import { bittiMi } from './akis';
import { HikayeKarti, HikayeSatiri } from './HikayeKarti';
import { konuRengi } from './renkler';
import { Simge, Yuz } from './simgeler';
import type { Durum, Seri } from './tipler';

type Props = { seriler: Seri[]; durum: Durum; gunun?: Seri; onAc(s: Seri, kart?: number): void };

export function Kesfet({ seriler, durum, gunun, onAc }: Props) {
  const [sorgu, setSorgu] = useState('');
  const [konu, setKonu] = useState<string | null>(null);
  const [okunmamis, setOkunmamis] = useState(false);
  const ekran = useRef<HTMLDivElement>(null);
  const giris = useRef<HTMLInputElement>(null);
  const aranan = useDeferredValue(sorgu.trim());

  const dizin = useMemo(() => dizinle(seriler), [seriler]);
  const sonuclar = useMemo(() => ara(dizin, aranan), [dizin, aranan]);
  const konular = useMemo(() => {
    const say = new Map<string, number>();
    for (const s of seriler) say.set(s.topic, (say.get(s.topic) ?? 0) + 1);
    return [...say].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
  }, [seriler]);

  const secili = konu && konular.some(([k]) => k === konu) ? konu : null;
  const liste = seriler.filter((s) => (!secili || s.topic === secili) && (!okunmamis || !bittiMi(s, durum)));
  liste.sort((a, b) => (b.eklendi ?? '').localeCompare(a.eklendi ?? '')); // son yazılanlar önde
  const oneCikan = !secili && gunun && liste.includes(gunun) ? gunun : undefined;
  const sec = (k: string | null) => {
    setKonu(k);
    ekran.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="ekran" ref={ekran}>
      <h1>Keşfet</h1>
      <div className="arama-kutusu">
        <label className="arama">
          {Simge.ara}
          <input
            ref={giris}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Hikâye, konu ya da isim ara"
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
        sonuclar.length ? (
          <>
            <p className="sayi" aria-live="polite">
              {sonuclar.length} hikâye
            </p>
            <ul className="liste">
              {sonuclar.map(({ seri, kart }) => (
                <HikayeSatiri
                  key={seri.id}
                  seri={seri}
                  kayit={durum[seri.id]}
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
            {konular.map(([k, n]) => (
              <button key={k} style={konuRengi(k)} aria-pressed={secili === k} onClick={() => sec(secili === k ? null : k)}>
                <i />
                {k} <small>{n}</small>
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
