import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { BegeniYaz } from './Begeni';
import { Gecis } from './Gecis';
import { HatirlaKarti } from './Hatirla';
import { HikayeSonu } from './HikayeSonu';
import { KartEkrani } from './KartEkrani';
import { ondenIndir } from './kurulum';
import { konuRengi } from './renkler';
import { Simge, Yuz } from './simgeler';
import type { Dizi, Durum, Kart, Oge, Seri } from './tipler';

/** Akış bu kadarlık parçalarla uzar. */
const PARCA = 50;
/** Kart bu kadar ekranda kalınca okunmuş sayılır; daha hızlı kaydırılan sayılmaz. */
const OKUNDU_MS = 3500;
const bolum = (el: HTMLElement, i: number) => el.children[i] as HTMLElement | undefined;
export const anahtar = (o: Oge) => (o.tip === 'kart' ? o.seri.cards[o.sira].id : o.tip === 'son' || o.tip === 'bugun' ? o.tip : o.tip === 'soru' ? `soru-${o.seri.id}-${o.no}` : `${o.tip}-${o.seri.id}`);

type Props = {
  ogeler: Oge[];
  baslangic: number;
  durum: Durum;
  /** Üstünde başka bir ekran açıkken okuma sayılmaz, odak alınmaz. */
  ortulu: boolean;
  oneriler?: Seri[];
  /** Bir dizinin bölümleri okunuyorsa dizi. */
  dizi?: Dizi;
  /** Akışın ilk ekranı. Çağrılınca bir sonrakine kaydırır. */
  bugun?(acik: boolean, ilerle: () => void): React.ReactNode;
  onAktif?(i: number): void;
  onOkundu(seri: Seri, sira: number): void;
  /** Hikâyenin sonu aşıldı. */
  onGecti(seri: Seri): void;
  onBegeni: BegeniYaz;
  onCevap(seri: Seri, no: number, dogru: boolean): void;
  onBuyut(k: Kart): void;
  onKesfet(): void;
  onAc?(s: Seri): void;
  onKapat?(): void;
  /** Dizide: kişileri ve önceki bölümleri hatırlatan pencere. Bölümde gösterecek bir şey varsa düğmesi çıkar. */
  notVar?(s: Seri): boolean;
  onNot?(s: Seri): void;
};

/** Kartların dikey kaydırıldığı ekran. Hem ana akış hem de Keşfet'ten açılan tek hikâye bunu kullanır. */
export function Okuyucu({ ogeler, baslangic, durum, ortulu, oneriler, dizi, bugun, onAktif, onOkundu, onGecti, onBegeni, onCevap, onBuyut, onKesfet, onAc, onKapat, notVar, onNot }: Props) {
  const [aktif, setAktif] = useState(baslangic);
  /** Geri düğmesi aşağı okurken yazının üstünden çekilir, yukarı kaydırınca döner. */
  const [geriAcik, setGeriAcik] = useState(true);
  const sonYer = useRef(0);
  /** Akış uzundur: yaklaşıldıkça sona eklenerek çizilir. */
  const [sinir, setSinir] = useState(() => baslangic + PARCA);
  const cizilen = useMemo(() => ogeler.slice(0, sinir), [ogeler, sinir]);
  const kaydirici = useRef<HTMLElement>(null);
  const aktifRef = useRef(baslangic);

  /** Ekranın ortasındaki kart. Ekran kendiliğinden hiçbir karta oturmaz, parmağın bıraktığı yerde kalır. */
  const konumla = useCallback(() => {
    const el = kaydirici.current;
    if (!el || !el.clientHeight) return;
    const orta = el.scrollTop + el.clientHeight / 2;
    let i = Math.min(aktifRef.current, el.children.length - 1);
    while (i > 0 && bolum(el, i)!.offsetTop > orta) i--;
    while (i < el.children.length - 1 && bolum(el, i + 1)!.offsetTop <= orta) i++;
    aktifRef.current = i;
    setAktif(i);
    const fark = el.scrollTop - sonYer.current;
    if (Math.abs(fark) > 6) {
      setGeriAcik(fark < 0 || el.scrollTop < 60);
      sonYer.current = el.scrollTop;
    }
  }, []);
  useEffect(() => onAktif?.(aktif), [aktif, onAktif]);
  useEffect(() => {
    if (aktif > sinir - PARCA / 2) setSinir((n) => n + PARCA);
  }, [aktif, sinir]);

  // Açılışta başlanacak karta gidilir. Ekran boyu değişince (yan çevirme, klavye) kartın aynı yerinde kalınır.
  useLayoutEffect(() => {
    const el = kaydirici.current;
    if (!el) return;
    const git = (i: number, oran = 0) => {
      const b = bolum(el, i);
      if (b) el.scrollTo({ top: b.offsetTop + oran * b.offsetHeight, behavior: 'instant' });
      sonYer.current = el.scrollTop;
    };
    git(aktifRef.current);
    const ilk = el.scrollTop;
    void document.fonts?.ready.then(() => el.scrollTop === ilk && git(aktifRef.current));
    let boy = `${el.clientWidth}x${el.clientHeight}`;
    let yer = { i: aktifRef.current, oran: 0 };
    const izle = () => {
      const b = bolum(el, aktifRef.current);
      if (b && `${el.clientWidth}x${el.clientHeight}` === boy) yer = { i: aktifRef.current, oran: (el.scrollTop - b.offsetTop) / b.offsetHeight };
    };
    el.addEventListener('scroll', izle, { passive: true });
    const g = new ResizeObserver(() => {
      const yeni = `${el.clientWidth}x${el.clientHeight}`;
      if (yeni === boy) return;
      boy = yeni;
      git(yer.i, yer.oran);
    });
    g.observe(el);
    return () => {
      g.disconnect();
      el.removeEventListener('scroll', izle);
    };
  }, []);

  const simdiki = ogeler[Math.min(aktif, ogeler.length - 1)];

  useEffect(() => {
    if (simdiki?.tip !== 'kart' || ortulu) return;
    const z = setTimeout(() => onOkundu(simdiki.seri, simdiki.sira), OKUNDU_MS);
    return () => clearTimeout(z);
  }, [simdiki, ortulu, onOkundu]);

  // Sonuna varılıp ileri geçilen hikâye ya biter ya da geçilmiş olur; yarım diye durmadan geri gelmez.
  const onceki = useRef(simdiki);
  useEffect(() => {
    const o = onceki.current;
    onceki.current = simdiki;
    if (o?.tip !== 'kart' || o.sira !== o.seri.cards.length - 1 || !simdiki || ortulu) return;
    const yer = ogeler.indexOf(o);
    if (yer >= 0 && ogeler.indexOf(simdiki) > yer) onGecti(o.seri);
  }, [simdiki, ogeler, ortulu, onGecti]);

  // Sonraki kartların görselleri önceden iner; internet kesilse de okuma sürer.
  useEffect(() => {
    const dur = new AbortController();
    const z = setTimeout(() => {
      if (!__CLAUDE__) return void ondenIndir(ogeler, aktif, dur.signal);
      for (const o of ogeler.slice(aktif + 3, aktif + 15)) if (o.tip === 'kart') new Image().src = o.seri.cards[o.sira].image.file;
    }, 900);
    return () => (clearTimeout(z), dur.abort());
  }, [ogeler, aktif]);

  const sonraki = (i: number) => {
    const o = ogeler[i + 1];
    return o?.tip === 'kart' ? o.seri : undefined;
  };
  const ilerle = (i: number) => {
    const el = kaydirici.current!;
    el.scrollTo({ top: bolum(el, i + 1)?.offsetTop, behavior: 'smooth' });
  };
  /** Beğenilmeyen hikâyenin ara sayfasına atlar. */
  const atla = useCallback((seri: Seri) => {
    const i = ogeler.findIndex((o) => o.tip === 'gecis' && o.seri === seri);
    const el = kaydirici.current;
    if (i < 0 || !el) return;
    onGecti(seri);
    el.scrollTo({ top: bolum(el, i)?.offsetTop, behavior: 'instant' });
  }, [ogeler, onGecti]);

  const notlu = simdiki?.tip === 'kart' && notVar?.(simdiki.seri) ? simdiki.seri : undefined;
  return (
    <div className="okuyucu">
      <main ref={kaydirici} tabIndex={-1} onScroll={konumla}>
        {cizilen.map((o, i) => (
          <section
            key={anahtar(o)}
            className={`${o.tip}${o.tip === 'kart' && o.sira === 0 ? ' kapak' : ''}${Math.abs(i - aktif) <= 3 ? ' yakin' : ''}`}
            style={o.tip === 'son' || o.tip === 'bugun' ? undefined : konuRengi((o.tip === 'gecis' && sonraki(i)?.topic) || o.seri.topic)}
            inert={Math.abs(i - aktif) > 1 || ortulu}
            aria-label={o.tip === 'kart' ? `${o.seri.title}, kart ${o.sira + 1}` : undefined}
          >
            {o.tip === 'kart' ? (
              <KartEkrani
                seri={o.seri}
                sira={o.sira}
                yakin={Math.abs(i - aktif) <= 3}
                diziAdi={o.seri.dizi ? dizi?.title : undefined}
                begeni={durum[o.seri.dizi ?? o.seri.id]?.begeni}
                onBuyut={onBuyut}
                geri={!!onKapat}
                not={!!notVar?.(o.seri)}
                onBegeni={onBegeni}
                onAtla={onKapat ? undefined : atla}
              />
            ) : o.tip === 'soru' ? (
              <HatirlaKarti seri={o.seri} no={o.no} kayit={durum[o.seri.id]} onCevap={(d) => onCevap(o.seri, o.no, d)} onHikaye={onAc && (() => onAc(o.seri))} />
            ) : o.tip === 'bugun' ? (
              bugun?.(i === aktif && !ortulu, () => ilerle(i))
            ) : o.tip === 'gecis' ? (
              <Gecis dizi={dizi} biten={o.seri} okundu={!durum[o.seri.id]?.gecildi} sonraki={sonraki(i)} yakin={Math.abs(i - aktif) <= 3} onBasla={() => ilerle(i)} onKesfet={onKesfet} />
            ) : o.tip === 'bitti' ? (
              <HikayeSonu seri={o.seri} dizi={dizi} oneriler={oneriler ?? []} onAc={onAc} onKapat={onKapat} />
            ) : (
              <div className="bos">
                <Yuz />
                <h2>Hepsini okudun</h2>
                <p>Yeni hikâyeler gelince buraya kendiliğinden eklenir.</p>
                <button className="dugme" onClick={onKesfet}>
                  Keşfet'e bak
                </button>
              </div>
            )}
          </section>
        ))}
      </main>

      {onKapat && (
        <button className={`ikon geri${geriAcik ? '' : ' gizli'}`} onClick={onKapat} aria-label="Geri" inert={ortulu}>
          {Simge.geri}
        </button>
      )}
      {notlu && (
        <button className={`ikon geri kimler${geriAcik ? '' : ' gizli'}`} onClick={() => onNot?.(notlu)} aria-label="Kim kim, ne oldu" inert={ortulu}>
          {Simge.kisiler}
        </button>
      )}
    </div>
  );
}
