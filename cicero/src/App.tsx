import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import uygulama from '../uygulama.json';
import { akisaEkle, akisKur, baslangicSirasi, birlestir, bittiMi, bosKayit, seriOgeleri, sirala } from './akis';
import type { Depo } from './depo/depo';
import { seridiKarart } from './gorunum';
import { Kesfet } from './Kesfet';
import { Kitaplik } from './Kitaplik';
import { Okuyucu } from './Okuyucu';
import { Resim } from './Resim';
import { Simge, Yuz } from './simgeler';
import type { Durum, Kart, Kayit, Oge, Seri, SoruCevabi, Tepki } from './tipler';

const YENILE_MS = 60 * 60 * 1000;

async function paketiGetir(): Promise<Seri[]> {
  const y = await fetch('./kartlar/kartlar.json', { cache: 'no-cache' });
  if (!y.ok) throw new Error(String(y.status));
  return y.json();
}
const birlesik = (a: Seri[], b: Seri[]) => [...new Map([...a, ...b].map((s) => [s.id, s])).values()];

type Sekme = 'akis' | 'kesfet' | 'kitaplik';
const SEKMELER: { id: Sekme; ad: string }[] = [
  { id: 'akis', ad: 'Akış' },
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
  const [akis, setAkis] = useState<{ ogeler: Oge[]; baslangic: number } | null>(null);
  const [hata, setHata] = useState(false);
  const [sekme, setSekme] = useState<Sekme>('akis');
  const [gorulen, setGorulen] = useState<Sekme[]>([]);
  const [okunan, setOkunan] = useState<{ ogeler: Oge[]; baslangic: number; no: number } | null>(null);
  const [buyuk, setBuyuk] = useState<Kart | null>(null);
  const aktif = useRef(0);
  const guncel = useRef({ seriler, durum });
  guncel.current = { seriler, durum };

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
    setAkis((a) => a && { ...a, ogeler: akisaEkle(a.ogeler, hepsi, guncel.current.durum) });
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
      const ogeler = akisKur(hepsi, birlesmis, Date.now());
      setAkis({ ogeler, baslangic: baslangicSirasi(ogeler, birlesmis) });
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

  const okundu = useCallback(
    (seri: Seri, sira: number) =>
      yaz(seri.id, (k) => {
        // Hızlı geçilen önceki kartlar da okunmuş sayılır; seri yarım kalıp durmadan geri gelmesin.
        const okunan = seri.cards.map((c) => c.id).filter((id, i) => i <= sira || k.okunan.includes(id));
        if (okunan.length === k.okunan.length) return k;
        const an = new Date().toISOString();
        const bitti = seri.cards.every((c) => okunan.includes(c.id));
        return { ...k, okunan, basladi: k.basladi ?? an, bitti: k.bitti ?? (bitti ? an : undefined) };
      }),
    [yaz],
  );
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
  const cevapla = useCallback((seri: Seri, soru: SoruCevabi) => yaz(seri.id, (k) => ({ ...k, soru })), [yaz]);

  const git = useCallback((s: Sekme) => {
    setSekme(s);
    if (s !== 'akis') setGorulen((g) => (g.includes(s) ? g : [...g, s]));
  }, []);
  const kesfeteGit = useCallback(() => git('kesfet'), [git]);

  /** Tek bir hikâyeyi açar: verilen karttan, yoksa kalınan yerden, bitmişse baştan. */
  const hikayeAc = useCallback((s: Seri, kart?: number) => {
    const ilk = s.cards.findIndex((k) => !guncel.current.durum[s.id]?.okunan.includes(k.id));
    setOkunan((o) => ({ ogeler: [...seriOgeleri(s), { tip: 'bitti', seri: s }], baslangic: kart ?? Math.max(0, ilk), no: (o?.no ?? 0) + 1 }));
  }, []);
  const hikayeKapat = useCallback(() => {
    const bakilan = (ogeler: Oge[]) => {
      const o = ogeler[aktif.current];
      return o?.tip === 'kart' ? o.seri : undefined;
    };
    setOkunan(null);
    // Ayrı açılıp bitirilen hikâye akışta ikinci kez çıkmasın; bakılan kartın yeri değişmez.
    setAkis((a) => a && { ...a, ogeler: a.ogeler.filter((o, i) => i <= aktif.current || o.tip !== 'kart' || o.seri === bakilan(a.ogeler) || !bittiMi(o.seri, guncel.current.durum)) });
  }, []);

  useGeriTusu((sekme !== 'akis' ? 1 : 0) + (okunan ? 1 : 0) + (buyuk ? 1 : 0), () => {
    if (buyuk) setBuyuk(null);
    else if (okunan) hikayeKapat();
    else setSekme('akis');
  });
  useEffect(() => seridiKarart(!!buyuk), [buyuk]);

  /** Günün hikâyesi: gün boyu aynı kalsın diye tarihe göre, okunmamışların arasından. */
  const gunun = useMemo(() => {
    const aday = seriler.filter((s) => !durum[s.id]?.basladi || durum[s.id].basladi!.slice(0, 10) === new Date().toISOString().slice(0, 10));
    const gun = Math.floor(Date.now() / 86_400_000);
    return aday.length ? aday[(gun * 7) % aday.length] : undefined;
    // eslint-disable-next-line -- okudukça değişmesin: yalnız hikâye listesi değişince yeniden seçilir
  }, [seriler]);

  const acikSeri = okunan?.ogeler[0].tip === 'kart' ? okunan.ogeler[0].seri : undefined;
  const oneriler = useMemo(() => {
    if (!acikSeri) return [];
    const okunmamis = sirala(seriler, durum).filter((s) => s.id !== acikSeri.id);
    return [...okunmamis.filter((s) => s.topic === acikSeri.topic), ...okunmamis.filter((s) => s.topic !== acikSeri.topic)].slice(0, 2);
  }, [acikSeri, seriler, durum]);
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

  const ortak = { durum, onOkundu: okundu, onTepki: tepkiVer, onCevap: cevapla, onBuyut: setBuyuk };
  const ustte = !!okunan || !!buyuk;
  return (
    <>
      <div className="govde-alan" inert={ustte}>
        <Okuyucu {...ortak} ogeler={akis.ogeler} baslangic={akis.baslangic} ortulu={sekme !== 'akis' || ustte} onAktif={aktifYaz} onKesfet={kesfeteGit} />
        {gorulen.map((s) => (
          <div key={s} className={`kap${sekme === s ? '' : ' gizli'}`} inert={sekme !== s}>
            {s === 'kesfet' ? (
              <Kesfet seriler={seriler} durum={durum} gunun={gunun} onAc={hikayeAc} />
            ) : (
              <Kitaplik seriler={seriler} durum={durum} onAc={hikayeAc} onKesfet={kesfeteGit} />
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

      {okunan && (
        <div className="ortu" role="dialog" aria-modal="true" aria-label={acikSeri?.title}>
          <Okuyucu key={okunan.no} {...ortak} ogeler={okunan.ogeler} baslangic={okunan.baslangic} ortulu={!!buyuk} oneriler={oneriler} onKesfet={kesfeteGit} onAc={hikayeAc} onKapat={hikayeKapat} />
        </div>
      )}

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
