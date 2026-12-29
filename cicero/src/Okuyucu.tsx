import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BegeniYaz } from './Begeni';
import { Gecis } from './Gecis';
import { HatirlaKarti } from './Hatirla';
import { HikayeSonu } from './HikayeSonu';
import { KartEkrani } from './KartEkrani';
import { ondenIndir } from './kurulum';
import { konuRengi } from './renkler';
import { Simge, Yuz } from './simgeler';
import type { Dizi, Durum, Kart, Oge, Seri } from './tipler';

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
};

/** Kartların dikey kaydırıldığı ekran. Hem ana akış hem de Keşfet'ten açılan tek hikâye bunu kullanır. */
export function Okuyucu({ ogeler, baslangic, durum, ortulu, oneriler, dizi, bugun, onAktif, onOkundu, onGecti, onBegeni, onCevap, onBuyut, onKesfet, onAc, onKapat }: Props) {
  const [aktif, setAktif] = useState(baslangic);
  const [icerde, setIcerde] = useState({ ust: true, devam: false });
  const kaydirici = useRef<HTMLElement>(null);
  const aktifRef = useRef(baslangic);

  /** Ekranın ortasındaki kartı bulur; uzun kartın neresinde olunduğuna göre üst şeridi ve devam okunu ayarlar. */
  const konumla = useCallback(() => {
    const el = kaydirici.current;
    if (!el || !el.clientHeight) return;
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
  useEffect(() => onAktif?.(aktif), [aktif, onAktif]);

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
      el.scrollTo({ top: bolum(el, aktifRef.current)?.offsetTop ?? 0, behavior: 'instant' });
      konumla();
    };
    yerlestir();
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
  const kapakta = simdiki?.tip === 'kart' && simdiki.sira === 0;

  return (
    <div className="okuyucu">
      <main ref={kaydirici} tabIndex={-1} onScroll={konumla}>
        {ogeler.map((o, i) => (
          <section
            key={anahtar(o)}
            className={`${o.tip}${o.tip === 'kart' && o.sira === 0 ? ' kapak' : ''}${Math.abs(i - aktif) <= 2 ? ' yakin' : ''}`}
            style={o.tip === 'son' || o.tip === 'bugun' ? undefined : konuRengi((o.tip === 'gecis' && sonraki(i)?.topic) || o.seri.topic)}
            inert={i !== aktif || ortulu}
            aria-label={o.tip === 'kart' ? `${o.seri.title}, kart ${o.sira + 1}` : undefined}
          >
            {o.tip === 'kart' ? (
              <KartEkrani
                seri={o.seri}
                sira={o.sira}
                yakin={Math.abs(i - aktif) <= 2}
                diziAdi={o.seri.dizi ? dizi?.title : undefined}
                begeni={durum[o.seri.dizi ?? o.seri.id]?.begeni}
                onBuyut={onBuyut}
                onBegeni={onBegeni}
                onAtla={onKapat ? undefined : atla}
              />
            ) : o.tip === 'soru' ? (
              <HatirlaKarti seri={o.seri} no={o.no} kayit={durum[o.seri.id]} onCevap={(d) => onCevap(o.seri, o.no, d)} onHikaye={onAc && (() => onAc(o.seri))} />
            ) : o.tip === 'bugun' ? (
              bugun?.(i === aktif && !ortulu, () => ilerle(i))
            ) : o.tip === 'gecis' ? (
              <Gecis dizi={dizi} biten={o.seri} okundu={!durum[o.seri.id]?.gecildi} sonraki={sonraki(i)} yakin={Math.abs(i - aktif) <= 2} onBasla={() => ilerle(i)} onKesfet={onKesfet} />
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

      {simdiki?.tip === 'kart' ? (
        <header className={`ust${icerde.ust ? '' : ' gizli'}`} inert={ortulu}>
          {onKapat && (
            <button className="ikon" onClick={onKapat} aria-label="Geri">
              {Simge.geri}
            </button>
          )}
          <p>
            <b>{simdiki.seri.title}</b>
            <span className="noktalar" role="img" aria-label={`Kart ${simdiki.sira + 1}, toplam ${simdiki.seri.cards.length}`}>
              {simdiki.seri.cards.map((k, i) => (
                <i key={k.id} className={i === simdiki.sira ? 'burada' : i < simdiki.sira ? 'gecti' : ''} />
              ))}
            </span>
          </p>
        </header>
      ) : (
        onKapat && (
          <button className="ikon tek" onClick={onKapat} aria-label="Kapat" inert={ortulu}>
            {Simge.kapat}
          </button>
        )
      )}

      {simdiki?.tip === 'kart' && (
        <div className={`devam${icerde.devam ? ' acik' : ''}${kapakta ? ' renkli' : ''}`} style={konuRengi(simdiki.seri.topic)} aria-hidden="true">
          {Simge.asagi}
        </div>
      )}
    </div>
  );
}
