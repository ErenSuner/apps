import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import uygulama from '../uygulama.json';
import { akisaEkle, akisKur, baslangicSirasi, birlestir, bosKayit, seriOgeleri } from './akis';
import type { Depo } from './depo/depo';
import { KartEkrani } from './KartEkrani';
import { ondenIndir } from './kurulum';
import { Okunanlar } from './Okunanlar';
import { Resim } from './Resim';
import { konuRengi } from './renkler';
import { Simge, Yuz } from './simgeler';
import { SoruEkrani } from './SoruEkrani';
import type { Durum, Kart, Kayit, Oge, Seri, Tepki } from './tipler';

const bolum = (el: HTMLElement, i: number) => el.children[i] as HTMLElement | undefined;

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
  const [icerde, setIcerde] = useState({ ust: true, devam: false });
  const [tekrar, setTekrar] = useState<{ ogeler: Oge[]; donus: number } | null>(null);
  const [liste, setListe] = useState(false);
  const [buyuk, setBuyuk] = useState<Kart | null>(null);
  const kaydirici = useRef<HTMLElement>(null);
  const hedef = useRef<number | null>(null);
  const aktifRef = useRef(0);
  const guncel = useRef({ seriler, durum });
  guncel.current = { seriler, durum };

  const ogeler = tekrar?.ogeler ?? akis;

  /** Ekranın ortasındaki kartı bulur; uzun kartın neresinde olunduğuna göre üst şeridi ve devam okunu ayarlar. */
  const konumla = useCallback(() => {
    const el = kaydirici.current;
    if (!el) return;
    const orta = el.scrollTop + el.clientHeight / 2;
    let i = Math.min(aktifRef.current, el.children.length - 1);
    while (i > 0 && bolum(el, i)!.offsetTop > orta) i--;
    while (i < el.children.length - 1 && bolum(el, i + 1)!.offsetTop <= orta) i++;
    aktifRef.current = i;
    setAktif(i);
    const b = bolum(el, i)!;
    const icte = el.scrollTop - b.offsetTop;
    const ust = icte < 60;
    const devam = icte < 30 && b.offsetHeight - el.clientHeight > 40;
    setIcerde((e) => (e.ust === ust && e.devam === devam ? e : { ust, devam }));
  }, []);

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
      aktifRef.current = hedef.current;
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
    el.scrollTo({ top: bolum(el, hedef.current)?.offsetTop ?? 0, behavior: 'instant' });
    hedef.current = null;
    konumla();
  }, [ogeler, konumla]);

  // Kart boylarını ölç: ekrandan belirgin uzunsa sonuna ikinci bir durak koy (hızlı kaydırma yazının sonunu
  // atlamasın), azıcık taşıyorsa fotoğrafı kısıp tek ekrana sığdır. Ekran boyu değişince aynı kartta kal.
  useLayoutEffect(() => {
    const el = kaydirici.current;
    if (!el) return;
    const olc = () => {
      const kartlar = [...el.querySelectorAll<HTMLElement>('section.kart')];
      for (const k of kartlar) delete k.dataset.boy;
      const fazla = kartlar.map((k) => k.offsetHeight - el.clientHeight);
      kartlar.forEach((k, i) => {
        if (fazla[i] > 56) k.dataset.boy = 'uzun';
        else if (fazla[i] > 0) k.dataset.boy = 'az';
      });
    };
    let boy = `${el.clientWidth}x${el.clientHeight}`;
    const yerlestir = () => {
      olc();
      el.scrollTo({ top: bolum(el, hedef.current ?? aktifRef.current)?.offsetTop ?? 0, behavior: 'instant' });
      konumla();
    };
    olc();
    void document.fonts?.ready.then(yerlestir);
    const g = new ResizeObserver(() => {
      const yeni = `${el.clientWidth}x${el.clientHeight}`;
      if (yeni === boy) return;
      boy = yeni;
      yerlestir();
    });
    g.observe(el);
    return () => g.disconnect();
  }, [ogeler, konumla]);

  const tepkiVer = useCallback(
    (seri: Seri, id: string, t: Tepki) =>
      yaz(seri.id, (k) => {
        const tepki = { ...k.tepki };
        if (tepki[id] === t) delete tepki[id];
        else tepki[id] = t;
        return { ...k, tepki };
      }),
    [yaz],
  );

  const simdiki = ogeler?.[Math.min(aktif, ogeler.length - 1)];
  const acik = liste || buyuk !== null;

  useEffect(() => {
    if (simdiki?.tip !== 'kart' || acik) return;
    const { seri, sira } = simdiki;
    const z = setTimeout(() => {
      yaz(seri.id, (k) => {
        // Hızlı geçilen önceki kartlar da okunmuş sayılır; seri yarım kalıp durmadan geri gelmesin.
        const okunan = seri.cards.map((c) => c.id).filter((id, i) => i <= sira || k.okunan.includes(id));
        if (okunan.length === k.okunan.length) return k;
        const an = new Date().toISOString();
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
    const dur = new AbortController();
    const z = setTimeout(() => {
      if (!__CLAUDE__) return void ondenIndir(ogeler, aktif, dur.signal);
      for (const o of ogeler.slice(aktif + 3, aktif + 15)) if (o.tip === 'kart') new Image().src = o.seri.cards[o.sira].image.file;
    }, 900);
    return () => (clearTimeout(z), dur.abort());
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
        onScroll={konumla}
      >
        {ogeler.map((o, i) => (
          <section
            key={anahtar(o)}
            className={`${o.tip}${Math.abs(i - aktif) <= 2 ? ' yakin' : ''}`}
            style={o.tip === 'son' ? undefined : konuRengi(o.seri.topic)}
            inert={i !== aktif || acik}
            aria-label={o.tip === 'kart' ? `${o.seri.topic}, kart ${o.sira + 1}` : undefined}
          >
            {o.tip === 'kart' ? (
              <KartEkrani
                seri={o.seri}
                sira={o.sira}
                yakin={Math.abs(i - aktif) <= 2}
                tepki={durum[o.seri.id]?.tepki[o.seri.cards[o.sira].id]}
                siradaki={o.sira === o.seri.cards.length - 1 ? sonrakiSeri(i)?.topic : undefined}
                onBuyut={setBuyuk}
                onTepki={tepkiVer}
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
        <nav style={konuRengi(simdiki.seri.topic)} className={icerde.ust ? '' : 'gizli'} inert={acik}>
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
                aktifRef.current = tekrar.donus;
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

      {simdiki?.tip === 'kart' && (
        <div className={`devam${icerde.devam ? ' acik' : ''}`} style={konuRengi(simdiki.seri.topic)} aria-hidden="true">
          {Simge.asagi}
        </div>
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
            aktifRef.current = 0;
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
