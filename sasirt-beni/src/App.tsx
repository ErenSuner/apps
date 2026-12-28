import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import uygulama from '../uygulama.json';
import { akisaEkle, akisKur, baslangicSirasi, birlestir, bosKayit, seriOgeleri } from './akis';
import type { Depo } from './depo/depo';
import { KartEkrani } from './KartEkrani';
import { Okunanlar } from './Okunanlar';
import { Resim } from './Resim';
import { konuRengi } from './renkler';
import { Simge, Yuz } from './simgeler';
import { SoruEkrani } from './SoruEkrani';
import type { Durum, Kart, Kayit, Oge, Seri } from './tipler';

const OKUNDU_MS = 1200;
const YENILE_MS = 60 * 60 * 1000;

async function paketiGetir(): Promise<Seri[]> {
  const y = await fetch('./kartlar/kartlar.json', { cache: 'no-cache' });
  if (!y.ok) throw new Error(String(y.status));
  return y.json();
}

const anahtar = (o: Oge) => (o.tip === 'kart' ? o.seri.cards[o.sira].id : o.tip === 'soru' ? `soru-${o.seri.id}` : 'son');
const birlesik = (a: Seri[], b: Seri[]) => [...new Map([...a, ...b].map((s) => [s.id, s])).values()];

export function App({ depo }: { depo: Depo }) {
  const [seriler, setSeriler] = useState<Seri[]>([]);
  const [durum, setDurum] = useState<Durum>({});
  const [akis, setAkis] = useState<Oge[] | null>(null);
  const [hata, setHata] = useState(false);
  const [aktif, setAktif] = useState(0);
  const [tekrar, setTekrar] = useState<{ ogeler: Oge[]; donus: number } | null>(null);
  const [liste, setListe] = useState(false);
  const [buyuk, setBuyuk] = useState<Kart | null>(null);
  const kaydirici = useRef<HTMLElement>(null);
  const hedef = useRef<number | null>(null);
  const guncel = useRef({ seriler, durum });
  guncel.current = { seriler, durum };

  const ogeler = tekrar?.ogeler ?? akis;

  const yaz = useCallback(
    (id: string, degistir: (k: Kayit) => Kayit) => {
      const eski = guncel.current.durum[id] ?? bosKayit();
      const yeni = degistir(eski);
      if (yeni === eski) return;
      guncel.current.durum = { ...guncel.current.durum, [id]: yeni };
      setDurum(guncel.current.durum);
      void depo.kaydet(id, yeni);
    },
    [depo],
  );

  const ekle = useCallback((gelen: Seri[]) => {
    const hepsi = birlesik(guncel.current.seriler, gelen);
    if (hepsi.length === guncel.current.seriler.length) return;
    guncel.current.seriler = hepsi;
    setSeriler(hepsi);
    setAkis((a) => a && akisaEkle(a, hepsi, guncel.current.durum));
  }, []);

  const basla = useCallback(async () => {
    setHata(false);
    try {
      const [paket, d] = await Promise.all([paketiGetir(), depo.yukle()]);
      const hepsi = birlesik(paket, guncel.current.seriler);
      const birlesmis = { ...d };
      for (const [id, k] of Object.entries(guncel.current.durum)) birlesmis[id] = birlestir(d[id], k);
      guncel.current = { seriler: hepsi, durum: birlesmis };
      setSeriler(hepsi);
      setDurum(birlesmis);
      const a = akisKur(hepsi, birlesmis, Date.now());
      hedef.current = baslangicSirasi(a, birlesmis);
      setAktif(hedef.current);
      setAkis(a);
    } catch {
      setHata(true);
    }
  }, [depo]);

  useEffect(() => {
    void basla();
    depo.yeniSeriler(ekle);
    const yenile = () => document.visibilityState === 'visible' && paketiGetir().then(ekle, () => {});
    const z = setInterval(yenile, YENILE_MS);
    document.addEventListener('visibilitychange', yenile);
    return () => {
      clearInterval(z);
      document.removeEventListener('visibilitychange', yenile);
    };
  }, [basla, depo, ekle]);

  // Akış değişince (açılış, tekrar okuma, geri dönüş) istenen karta animasyonsuz geç.
  useEffect(() => {
    const el = kaydirici.current;
    if (!el || hedef.current === null) return;
    el.scrollTo({ top: hedef.current * el.clientHeight, behavior: 'instant' });
    hedef.current = null;
  }, [ogeler]);

  // Ekran boyu değişince (adres çubuğu, döndürme) aynı kartta kal.
  const aktifRef = useRef(0);
  aktifRef.current = aktif;
  useEffect(() => {
    const el = kaydirici.current;
    if (!el) return;
    let boy = el.clientHeight;
    const g = new ResizeObserver(() => {
      if (el.clientHeight === boy) return;
      boy = el.clientHeight;
      el.scrollTo({ top: aktifRef.current * boy, behavior: 'instant' });
    });
    g.observe(el);
    return () => g.disconnect();
  }, [ogeler === null]);

  const simdiki = ogeler?.[Math.min(aktif, ogeler.length - 1)];
  const acik = liste || buyuk !== null;

  useEffect(() => {
    if (simdiki?.tip !== 'kart' || acik) return;
    const { seri, sira } = simdiki;
    const z = setTimeout(() => {
      yaz(seri.id, (k) => {
        const id = seri.cards[sira].id;
        if (k.okunan.includes(id)) return k;
        const an = new Date().toISOString();
        const okunan = [...k.okunan, id];
        const bitti = seri.cards.every((c) => okunan.includes(c.id));
        return { ...k, okunan, basladi: k.basladi ?? an, bitti: k.bitti ?? (bitti ? an : undefined) };
      });
    }, OKUNDU_MS);
    return () => clearTimeout(z);
  }, [simdiki, acik, yaz]);

  // Esc ve Android'in geri tuşu uygulamadan çıkmadan önce açık pencereyi kapatır.
  useEffect(() => {
    if (!acik) return;
    const kapat = () => (setListe(false), setBuyuk(null));
    const tus = (e: KeyboardEvent) => e.key === 'Escape' && kapat();
    addEventListener('keydown', tus);
    let geriyle = false;
    const geri = () => ((geriyle = true), kapat());
    if (!__CLAUDE__) {
      history.pushState({ pencere: true }, '');
      addEventListener('popstate', geri);
    }
    return () => {
      removeEventListener('keydown', tus);
      removeEventListener('popstate', geri);
      if (!__CLAUDE__ && !geriyle) history.back();
    };
  }, [acik]);

  const bekleyen = useMemo(
    () => seriler.reduce((t, s) => t + s.cards.filter((k) => !durum[s.id]?.okunan.includes(k.id)).length, 0),
    [seriler, durum],
  );

  // Sonraki kartların görselleri önceden iner; internet kesilse de okuma sürer.
  useEffect(() => {
    if (!ogeler) return;
    const z = setTimeout(() => {
      for (const o of ogeler.slice(aktif + 3, aktif + 15)) if (o.tip === 'kart') new Image().src = o.seri.cards[o.sira].image.file;
    }, 900);
    return () => clearTimeout(z);
  }, [ogeler, aktif]);

  if (!ogeler)
    return (
      <div className="acilis">
        <Yuz mutsuz={hata} />
        <h1>{uygulama.ad}</h1>
        {hata && (
          <>
            <p>Kartlar yüklenemedi. İnternet bağlantısı gelince yeniden açılır.</p>
            <button onClick={() => void basla()}>Yeniden yükle</button>
          </>
        )}
      </div>
    );

  const sonrakiSeri = (i: number) => {
    const o = ogeler.slice(i + 1).find((x) => x.tip === 'kart');
    return o?.tip === 'kart' ? o.seri : undefined;
  };

  return (
    <>
      <main
        ref={kaydirici}
        tabIndex={-1}
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollTop / el.clientHeight);
          if (i !== aktif) setAktif(i);
        }}
      >
        {ogeler.map((o, i) => (
          <section
            key={anahtar(o)}
            className={o.tip}
            style={o.tip === 'son' ? undefined : konuRengi(o.seri.topic)}
            inert={i !== aktif || acik}
            aria-label={o.tip === 'kart' ? `${o.seri.topic}, kart ${o.sira + 1}` : undefined}
          >
            {Math.abs(i - aktif) > 2 ? null : o.tip === 'kart' ? (
              <KartEkrani
                seri={o.seri}
                sira={o.sira}
                tepki={durum[o.seri.id]?.tepki[o.seri.cards[o.sira].id]}
                siradaki={sonrakiSeri(i)}
                onBuyut={setBuyuk}
                onTepki={(t) =>
                  yaz(o.seri.id, (k) => {
                    const id = o.seri.cards[o.sira].id;
                    const tepki = { ...k.tepki };
                    if (tepki[id] === t) delete tepki[id];
                    else tepki[id] = t;
                    return { ...k, tepki };
                  })
                }
              />
            ) : o.tip === 'soru' ? (
              <SoruEkrani seri={o.seri} cevap={durum[o.seri.id]?.soru} onCevap={(soru) => yaz(o.seri.id, (k) => ({ ...k, soru }))} />
            ) : (
              <div className="bitis">
                <Yuz />
                <h2>Hepsini okudun</h2>
                <p>Yeni kartlar hazırlanıyor. Gelince buraya kendiliğinden eklenecek.</p>
                <button onClick={() => setListe(true)}>Okuduklarına bak</button>
              </div>
            )}
          </section>
        ))}
      </main>

      {simdiki && simdiki.tip !== 'son' && (
        <nav style={konuRengi(simdiki.seri.topic)} inert={acik}>
          <div className="konu">
            <b>{simdiki.seri.topic}</b>
            {simdiki.tip === 'kart' && (
              <span className="adimlar" role="img" aria-label={`Kart ${simdiki.sira + 1}, toplam ${simdiki.seri.cards.length}`}>
                {simdiki.seri.cards.map((k, i) => (
                  <i key={k.id} className={i <= simdiki.sira ? 'dolu' : ''} />
                ))}
              </span>
            )}
          </div>
          {tekrar ? (
            <button
              className="yuvarlak genis"
              onClick={() => {
                hedef.current = tekrar.donus;
                setAktif(tekrar.donus);
                setTekrar(null);
              }}
            >
              Akışa dön
            </button>
          ) : (
            <button className="yuvarlak" onClick={() => setListe(true)} aria-label="Okuduklarını aç">
              {Simge.liste}
            </button>
          )}
        </nav>
      )}

      {liste && (
        <Okunanlar
          seriler={seriler}
          durum={durum}
          bekleyen={bekleyen}
          onKapat={() => setListe(false)}
          onAc={(s) => {
            hedef.current = 0;
            setTekrar({ ogeler: seriOgeleri(s), donus: tekrar?.donus ?? aktif });
            setAktif(0);
            setListe(false);
          }}
        />
      )}

      {buyuk && (
        <div className="ortu buyuk" role="dialog" aria-modal="true" aria-label="Görsel" onClick={() => setBuyuk(null)}>
          <Resim gorsel={buyuk.image} alt={buyuk.image.alt} />
          <button className="yuvarlak" aria-label="Kapat">
            {Simge.kapat}
          </button>
          <p onClick={(e) => e.stopPropagation()}>
            {buyuk.image.alt}
            <small>
              {[buyuk.image.credit, buyuk.image.license].filter(Boolean).join(', ')}
              {buyuk.image.sourceUrl?.startsWith('https://') && (
                <>
                  {' '}
                  <a href={buyuk.image.sourceUrl} target="_blank" rel="noopener noreferrer">
                    Kaynağı
                  </a>
                </>
              )}
            </small>
          </p>
        </div>
      )}
    </>
  );
}
