import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import uygulama from '../uygulama.json';
import { akisaEkle, akisKur, birlestir, bittiMi, bosKayit, diziOgeleri, gectiYaz, kalinan, kartOgeleri, okunduYaz, sirala } from './akis';
import { Bugun } from './Bugun';
import type { Depo } from './depo/depo';
import { acilacak } from './depo/uygulama';
import { Diziler, DiziSayfasi } from './Diziler';
import { seridiKarart } from './gorunum';
import { Tekrar } from './Hatirla';
import { Kesfet } from './Kesfet';
import { KimKim, notuVar } from './KimKim';
import { Kitaplik } from './Kitaplik';
import { Okuyucu } from './Okuyucu';
import { goruldu, oneriSec } from './oneri';
import { Resim } from './Resim';
import { Simge, Yuz } from './simgeler';
import { bugunku, cevapYaz, type Hatirlatma } from './tekrar';
import type { Dizi, Durum, Kart, Kayit, Oge, Seri } from './tipler';
import { gunu } from './zevk';

const YENILE_MS = 60 * 60 * 1000;
/** Bu kadar uzak kalınınca (ya da gün dönünce) dönüş yeni bir giriş sayılır: akış ve öneriler tazelenir. */
const YENI_GIRIS_MS = 2 * 60 * 60 * 1000;

async function paketiGetir(): Promise<Seri[]> {
  const y = await fetch('./kartlar/kartlar.json', { cache: 'no-cache' });
  if (!y.ok) throw new Error(String(y.status));
  return y.json();
}
const birlesik = (a: Seri[], b: Seri[]) => [...new Map([...a, ...b].map((s) => [s.id, s])).values()];

type Sekme = 'akis' | 'diziler' | 'kesfet' | 'kitaplik';
const SEKMELER: { id: Sekme; ad: string }[] = [
  { id: 'akis', ad: 'Akış' },
  { id: 'diziler', ad: 'Seriler' },
  { id: 'kesfet', ad: 'Keşfet' },
  { id: 'kitaplik', ad: 'Kitaplığım' },
];

/** Açık katman sayısını tarayıcı geçmişiyle eşler: Android'in geri tuşu uygulamadan çıkmadan önce en üsttekini kapatır. */
function useGeriTusu(derinlik: number, ustuKapat: () => void) {
  const itilen = useRef(0);
  const yoksay = useRef(0);
  const kapat = useRef(ustuKapat);
  kapat.current = ustuKapat;
  useEffect(() => {
    const tus = (e: KeyboardEvent) => e.key === 'Escape' && kapat.current();
    const geri = () => {
      if (yoksay.current) return void yoksay.current--;
      if (!itilen.current) return;
      itilen.current--;
      kapat.current();
    };
    addEventListener('keydown', tus);
    if (!__CLAUDE__) addEventListener('popstate', geri);
    return () => {
      removeEventListener('keydown', tus);
      removeEventListener('popstate', geri);
    };
  }, []);
  useEffect(() => {
    if (__CLAUDE__) return;
    const fark = derinlik - itilen.current;
    itilen.current = derinlik;
    for (let i = 0; i < fark; i++) history.pushState({ katman: true }, '');
    if (fark < 0) {
      yoksay.current++;
      history.go(fark);
    }
  }, [derinlik]);
}

export function App({ depo }: { depo: Depo }) {
  const [seriler, setSeriler] = useState<Seri[]>([]);
  const [durum, setDurum] = useState<Durum>({});
  const [diziler, setDiziler] = useState<Dizi[]>([]);
  /** no: kaçıncı giriş; değişince akış baştan kurulur. */
  const [akis, setAkis] = useState<{ ogeler: Oge[]; no: number } | null>(null);
  const [oneriler, setOneriler] = useState<{ tip: 'seri' | 'dizi'; id: string }[]>([]);
  const gorulenOneri = useRef(new Set<string>());
  const gosterilen = useRef<string[]>([]);
  const ilkGelen = useRef<(() => void) | null>(null);
  const [hata, setHata] = useState(false);
  const [sekme, setSekme] = useState<Sekme>('akis');
  const [gorulen, setGorulen] = useState<Sekme[]>([]);
  const [okunan, setOkunan] = useState<{ ogeler: Oge[]; baslangic: number; no: number; dizi?: Dizi } | null>(null);
  const [acikDizi, setAcikDizi] = useState<string | null>(null);
  const [tekrar, setTekrar] = useState<Hatirlatma[] | null>(null);
  /** "Kim kim?" penceresi hangi bölüm için açık. */
  const [not, setNot] = useState<Seri | null>(null);
  const [buyuk, setBuyuk] = useState<Kart | null>(null);
  const aktif = useRef(0);
  const yuklendi = useRef(false);
  const guncel = useRef({ seriler, diziler, durum });
  guncel.current = { seriler, diziler, durum };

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

  /** Önerileri yeniden seçer: görülmekte olanlar kalır, eskiyen ya da istenmeyenin yerine yenisi gelir. */
  const onerileriSec = useCallback((bastan = false) => {
    const { seriler: s, diziler: d, durum: k } = guncel.current;
    const an = Date.now();
    const { oneriler: yeni, elenen } = oneriSec(s, d, k, an, gunu(an), bastan ? [] : gosterilen.current);
    for (const id of elenen) if (!gorulenOneri.current.has(id)) yaz(id, (x) => ({ ...x, oneri: { ...x.oneri!, elendi: new Date(an).toISOString() } }));
    gosterilen.current = yeni.map((o) => o.is.id);
    setOneriler(yeni.map((o) => ({ tip: o.tip, id: o.is.id })));
    return new Set(yeni.map((o) => o.is.id));
  }, [yaz]);

  const ekle = useCallback((gelen: Seri[], gelenDiziler?: Dizi[]) => {
    ilkGelen.current?.();
    const g = guncel.current;
    const hepsi = birlesik(g.seriler, gelen);
    const yeniSeri = hepsi.length !== g.seriler.length;
    // Düzeltilen hikâye de hemen yenilenir. Okunmakta olan akış kendi kopyasını taşır, o yüzden parmağın altında değişmez.
    const surum = new Map(g.seriler.map((s) => [s.id, s.guncellendi]));
    const duzelen = gelen.some((s) => surum.has(s.id) && surum.get(s.id) !== s.guncellendi);
    const yeniDizi = !!gelenDiziler?.length && JSON.stringify(gelenDiziler) !== JSON.stringify(g.diziler);
    if (!yeniSeri && !yeniDizi && !duzelen) return;
    if (yeniSeri || duzelen) setSeriler((g.seriler = hepsi));
    if (yeniDizi) setDiziler((g.diziler = gelenDiziler));
    if (!yuklendi.current || (!yeniSeri && !yeniDizi)) return;
    onerileriSec();
    if (yeniSeri) setAkis((a) => a && { ...a, ogeler: akisaEkle(a.ogeler, hepsi, g.durum, aktif.current) });
  }, [onerileriSec]);

  /** Yeni bir giriş: akış "Bugün" ekranından başlar, yarım kalan hikâye kaldığı karttan gelir. */
  const girisYap = useCallback(() => {
    gorulenOneri.current.clear();
    const onerilen = onerileriSec(true);
    const { seriler: s, durum: d } = guncel.current;
    aktif.current = 0;
    setAkis((a) => ({ ogeler: akisKur(s, d, bugunku(s, d, Date.now()), onerilen), no: (a?.no ?? 0) + 1 }));
  }, [onerileriSec]);

  const basla = useCallback(async () => {
    setHata(false);
    try {
      // Telefondaki kopya hemen gelir; ilk ekran kurulduktan sonra değişmesin diye kısa bir süre beklenir.
      const gelsin = new Promise<void>((r) => ((ilkGelen.current = r), setTimeout(r, 1200)));
      depo.yeniSeriler(ekle);
      const [paket, d] = await Promise.all([paketiGetir(), depo.yukle(), gelsin]);
      const g = guncel.current;
      g.seriler = birlesik(paket, g.seriler);
      const birlesmis = { ...d };
      for (const [id, k] of Object.entries(g.durum)) birlesmis[id] = birlestir(d[id], k);
      g.durum = birlesmis;
      setSeriler(g.seriler);
      setDurum(birlesmis);
      yuklendi.current = true;
      girisYap();
    } catch {
      setHata(true);
    }
  }, [depo, ekle, girisYap]);

  useEffect(() => {
    void basla();
    const yenile = () => document.visibilityState === 'visible' && paketiGetir().then(ekle, () => {});
    const z = setInterval(yenile, YENILE_MS);
    document.addEventListener('visibilitychange', yenile);
    return () => {
      clearInterval(z);
      document.removeEventListener('visibilitychange', yenile);
    };
  }, [basla, depo, ekle]);

  const okundu = useCallback((seri: Seri, sira: number) => yaz(seri.id, (k) => okunduYaz(seri, k, sira, new Date().toISOString())), [yaz]);
  const gecti = useCallback((seri: Seri) => yaz(seri.id, (k) => gectiYaz(seri, k, new Date().toISOString())), [yaz]);
  const begen = useCallback(
    (id: string, b: 1 | -1) =>
      yaz(id, (k) => {
        const { begeni, ...kalan } = k;
        return begeni === b ? kalan : { ...kalan, begeni: b };
      }),
    [yaz],
  );
  const cevapla = useCallback((seri: Seri, no: number, dogru: boolean) => yaz(seri.id, (k) => cevapYaz(k, no, dogru, Date.now())), [yaz]);
  const oneriBegen = useCallback((id: string, b: 1 | -1) => (begen(id, b), onerileriSec()), [begen, onerileriSec]);
  const oneriGoruldu = useCallback(
    (id: string) => {
      if (gorulenOneri.current.has(id)) return;
      gorulenOneri.current.add(id);
      yaz(id, (k) => goruldu(k, new Date().toISOString()));
    },
    [yaz],
  );
  /** Okur hepsini değiştir dedi: gösterilenler açılmamış sayılıp elenir. */
  const onerileriDegistir = useCallback(() => {
    const an = new Date().toISOString();
    for (const { id } of oneriler) yaz(id, (k) => ({ ...k, oneri: { n: k.oneri?.n ?? 1, ilk: k.oneri?.ilk ?? an, elendi: an } }));
    onerileriSec();
  }, [oneriler, yaz, onerileriSec]);

  // Uzun aradan sonra dönülünce yeni giriş. Açık bir hikâye ya da pencere varsa yarıda kesilmez.
  const mesgul = !!okunan || !!acikDizi || !!tekrar || !!not || !!buyuk;
  useEffect(() => {
    let gitti = Date.now();
    const bak = () => {
      if (document.visibilityState === 'hidden') return void (gitti = Date.now());
      if (yuklendi.current && !mesgul && (Date.now() - gitti > YENI_GIRIS_MS || gunu(gitti) !== gunu(Date.now()))) girisYap();
    };
    document.addEventListener('visibilitychange', bak);
    return () => document.removeEventListener('visibilitychange', bak);
  }, [mesgul, girisYap]);

  const git = useCallback((s: Sekme) => {
    setSekme(s);
    if (s !== 'akis') setGorulen((g) => (g.includes(s) ? g : [...g, s]));
  }, []);
  const kesfeteGit = useCallback(() => git('kesfet'), [git]);

  /** Tek bir hikâyeyi açar: verilen karttan, yoksa kalınan yerden, bitmişse baştan. */
  const hikayeAc = useCallback((s: Seri, kart?: number) => {
    const dizi = s.dizi && guncel.current.diziler.find((d) => d.id === s.dizi);
    if (dizi) {
      setAcikDizi(dizi.id); // kapatınca bölüm zincirine dönülür
      return setOkunan((o) => ({ ogeler: diziOgeleri(dizi, guncel.current.seriler, s.id), baslangic: kart ?? kalinan(s, guncel.current.durum), no: (o?.no ?? 0) + 1, dizi }));
    }
    setOkunan((o) => ({ ogeler: [...kartOgeleri(s), { tip: 'bitti', seri: s }], baslangic: kart ?? kalinan(s, guncel.current.durum), no: (o?.no ?? 0) + 1 }));
  }, []);
  const bolumAc = useCallback((id: string) => {
    const s = guncel.current.seriler.find((x) => x.id === id);
    if (s) hikayeAc(s);
  }, [hikayeAc]);
  const diziAc = useCallback((d: Dizi) => setAcikDizi(d.id), []);
  const tekrarAc = useCallback(() => {
    const l = bugunku(guncel.current.seriler, guncel.current.durum, Date.now());
    if (l.length) setTekrar(l);
  }, []);
  const acildi = useRef(false);
  useEffect(() => {
    if (acildi.current || !akis) return;
    if (diziler.some((d) => d.id === acilacak)) {
      acildi.current = true;
      return setAcikDizi(acilacak!);
    }
    const s = seriler.find((x) => x.id === acilacak);
    if (!s || (s.dizi && !diziler.length)) return;
    acildi.current = true;
    hikayeAc(s, 0);
  }, [akis, seriler, diziler, hikayeAc]);
  const hikayeKapat = useCallback(() => {
    const bakilan = (ogeler: Oge[]) => {
      const o = ogeler[aktif.current];
      return o?.tip === 'kart' || o?.tip === 'gecis' ? o.seri : undefined;
    };
    setOkunan(null);
    // Ayrı açılıp bitirilen hikâye akışta ikinci kez çıkmasın; bakılan kartın yeri değişmez.
    setAkis((a) => a && { ...a, ogeler: a.ogeler.filter((o, i) => i <= aktif.current || (o.tip !== 'kart' && o.tip !== 'gecis') || o.seri === bakilan(a.ogeler) || !bittiMi(o.seri, guncel.current.durum)) });
    onerileriSec();
  }, [onerileriSec]);

  useGeriTusu([sekme !== 'akis', acikDizi, tekrar, okunan, not, buyuk].filter(Boolean).length, () => {
    if (buyuk) setBuyuk(null);
    else if (not) setNot(null);
    else if (okunan) hikayeKapat();
    else if (tekrar) setTekrar(null);
    else if (acikDizi) setAcikDizi(null);
    else setSekme('akis');
  });
  useEffect(() => seridiKarart(!!buyuk), [buyuk]);

  /** Keşfet'in kapağı: önerilerde ve akışın başında olmayan, sıradaki en uygun hikâye. */
  const gunun = useMemo(() => {
    const basta = new Set(akis?.ogeler.flatMap((o) => (o.tip === 'kart' ? [o.seri.id] : [])).filter((id, i, l) => l.indexOf(id) === i).slice(0, 3));
    return sirala(seriler, guncel.current.durum).find((s) => {
      const { width = 4, height = 3 } = s.cards[0].image; // çok ince uzun fotoğraf geniş kapakta anlaşılmaz
      return width / height > 0.6 && !basta.has(s.id) && !oneriler.some((o) => o.id === s.id) && !guncel.current.durum[s.id]?.basladi;
    });
    // eslint-disable-next-line -- okudukça değişmesin: yalnız yeni girişte ya da hikâye listesi değişince yeniden seçilir
  }, [seriler, akis?.no]);

  const oneriIsleri = useMemo(
    () =>
      oneriler.flatMap(({ tip, id }) => {
        const is = tip === 'dizi' ? diziler.find((d) => d.id === id) : seriler.find((s) => s.id === id);
        return is ? [(tip === 'dizi' ? { tip, is: is as Dizi } : { tip, is: is as Seri })] : [];
      }),
    [oneriler, seriler, diziler],
  );
  const soruSayisi = useMemo(() => bugunku(seriler, durum, Date.now()).length, [seriler, durum]);
  const acikSeri = okunan?.ogeler[0].tip === 'kart' ? okunan.ogeler[0].seri : undefined;
  const sonrasi = useMemo(() => {
    if (!acikSeri || acikSeri.dizi) return [];
    const okunmamis = sirala(seriler, durum).filter((s) => s.id !== acikSeri.id);
    return [...okunmamis.filter((s) => s.topic === acikSeri.topic), ...okunmamis.filter((s) => s.topic !== acikSeri.topic)].slice(0, 2);
  }, [acikSeri, seriler, durum]);
  const notVar = useCallback((s: Seri) => notuVar(diziler.find((d) => d.id === s.dizi), seriler, s), [diziler, seriler]);
  const notDizisi = not && diziler.find((d) => d.id === not.dizi);
  const aktifYaz = useCallback((i: number) => void (aktif.current = i), []);

  if (!akis)
    return (
      <div className="acilis">
        <Yuz mutsuz={hata} />
        <h1>{uygulama.ad}</h1>
        {hata && (
          <>
            <p>Hikâyeler yüklenemedi. İnternet bağlantını kontrol et.</p>
            <button className="dugme" onClick={() => void basla()}>
              Yeniden dene
            </button>
          </>
        )}
      </div>
    );

  const ortak = { durum, onOkundu: okundu, onGecti: gecti, onBegeni: begen, onCevap: cevapla, onBuyut: setBuyuk };
  const ustte = mesgul;
  const dizi = diziler.find((d) => d.id === acikDizi);
  return (
    <>
      <div className="govde-alan" inert={ustte}>
        <Okuyucu
          key={akis.no}
          {...ortak}
          ogeler={akis.ogeler}
          baslangic={0}
          ortulu={sekme !== 'akis' || ustte}
          onAktif={aktifYaz}
          onKesfet={kesfeteGit}
          onAc={hikayeAc}
          bugun={(acik, ilerle) => {
            const ilk = akis.ogeler[1];
            return (
              <Bugun
                acik={acik}
                durum={durum}
                seriler={seriler}
                diziler={diziler}
                oneriler={oneriIsleri}
                soruSayisi={soruSayisi}
                siradaki={ilk?.tip === 'kart' ? ilk.seri : undefined}
                onTekrar={tekrarAc}
                onAc={hikayeAc}
                onDizi={diziAc}
                onBolum={bolumAc}
                onBegeni={oneriBegen}
                onGoruldu={oneriGoruldu}
                onDegistir={onerileriDegistir}
                onBasla={ilerle}
              />
            );
          }}
        />
        {gorulen.map((s) => (
          <div key={s} className={`kap${sekme === s ? '' : ' gizli'}`} inert={sekme !== s}>
            {s === 'diziler' ? (
              <Diziler diziler={diziler} seriler={seriler} durum={durum} onAc={diziAc} />
            ) : s === 'kesfet' ? (
              <Kesfet seriler={seriler} diziler={diziler} durum={durum} gunun={gunun} onAc={hikayeAc} onDizi={diziAc} />
            ) : (
              <Kitaplik seriler={seriler} diziler={diziler} durum={durum} soruSayisi={soruSayisi} onAc={hikayeAc} onDizi={diziAc} onTekrar={tekrarAc} onKesfet={kesfeteGit} />
            )}
          </div>
        ))}
      </div>
      <nav className="sekmeler" aria-label="Ana menü" inert={ustte}>
        {SEKMELER.map((s) => (
          <button
            key={s.id}
            aria-current={sekme === s.id ? 'page' : undefined}
            onClick={() => (sekme === s.id ? document.querySelector('.kap:not(.gizli) .ekran')?.scrollTo({ top: 0, behavior: 'smooth' }) : git(s.id))}
          >
            <span>{Simge[s.id]}</span>
            {s.ad}
          </button>
        ))}
      </nav>

      {dizi && (
        <div className="ortu" role="dialog" aria-modal="true" aria-label={dizi.title} inert={!!okunan || !!not || !!buyuk}>
          <DiziSayfasi dizi={dizi} seriler={seriler} durum={durum} onBolum={bolumAc} onBegeni={begen} onNot={setNot} onKapat={() => setAcikDizi(null)} />
        </div>
      )}
      {tekrar && (
        <div className="ortu" role="dialog" aria-modal="true" aria-label="Kısa tekrar" inert={!!okunan || !!buyuk}>
          <Tekrar liste={tekrar} durum={durum} onCevap={cevapla} onHikaye={(x) => hikayeAc(x, 0)} onKapat={() => setTekrar(null)} />
        </div>
      )}
      {okunan && (
        <div className="ortu" role="dialog" aria-modal="true" aria-label={acikSeri?.title}>
          <Okuyucu key={okunan.no} {...ortak} ogeler={okunan.ogeler} baslangic={okunan.baslangic} ortulu={!!buyuk || !!not} notVar={notVar} onNot={setNot} dizi={okunan.dizi} oneriler={sonrasi} onKesfet={kesfeteGit} onAc={hikayeAc} onKapat={hikayeKapat} />
        </div>
      )}

      {not && notDizisi && <KimKim key={not.id} dizi={notDizisi} seri={not} seriler={seriler} onKapat={() => setNot(null)} />}

      {buyuk && (
        <div className="ortu buyuk" role="dialog" aria-modal="true" aria-label="Görsel" onClick={() => setBuyuk(null)}>
          <Resim gorsel={buyuk.image} alt={buyuk.image.alt} />
          <button className="ikon tek" aria-label="Kapat">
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
