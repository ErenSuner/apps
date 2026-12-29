import { useState } from 'react';
import { konuRengi } from './renkler';
import { Resim } from './Resim';
import { Simge } from './simgeler';
import { sorulari, type Hatirlatma } from './tekrar';
import type { Kayit, Seri } from './tipler';

const NE_ZAMAN = (gun: number) => (gun <= 1 ? 'yarın' : gun < 14 ? `${gun} gün sonra` : gun < 60 ? `${Math.round(gun / 7)} hafta sonra` : `${Math.round(gun / 30)} ay sonra`);
const gunFarki = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

type SoruProps = { seri: Seri; no: number; kayit?: Kayit; onCevap(dogru: boolean): void; onHikaye?(): void; onSonra?(): void };

/** Bir hatırlama sorusu: önce akıldan cevaplanır, sonra bakılır. Şık yoktur, çünkü asıl kalıcı olan aklından çıkarmaktır. */
export function HatirlaKarti({ seri, no, kayit, onCevap, onHikaye, onSonra }: SoruProps) {
  const s = sorulari(seri)[no];
  const [acik, setAcik] = useState(false);
  const [cevap, setCevap] = useState<boolean>();
  const t = kayit?.tekrar?.[no];
  const sec = (dogru: boolean) => {
    navigator.vibrate?.(dogru ? [10, 40, 18] : 10);
    setCevap(dogru);
    onCevap(dogru);
  };
  if (!s) return null;
  return (
    <div className="hatirla">
      <button className="soru-ust" onClick={onHikaye} disabled={!onHikaye || !acik}>
        <Resim kucuk gorsel={seri.cards[0].image} />
        <span>
          Aklında mı?
          <b>{seri.title}</b>
        </span>
      </button>
      <h2>{s.soru}</h2>
      <div className="cevap" aria-live="polite">
        {acik ? <p>{s.cevap}</p> : <p className="ipucu">Önce aklından cevapla, sonra bak.</p>}
      </div>
      <div className="hatirla-alt">
        {!acik ? (
          <button className="dugme" onClick={() => setAcik(true)}>
            Cevabı göster
          </button>
        ) : cevap === undefined ? (
          <>
            <button className="dugme ikinci" onClick={() => sec(false)}>
              Unutmuşum
            </button>
            <button className="dugme" onClick={() => sec(true)}>
              Hatırladım
            </button>
          </>
        ) : onSonra ? (
          <button className="dugme" onClick={onSonra}>
            Devam
          </button>
        ) : (
          <p className="ne-zaman">{t ? `Bunu ${NE_ZAMAN(gunFarki(t[2], t[1]))} yeniden soracağım.` : ''}</p>
        )}
      </div>
    </div>
  );
}

type Props = { liste: Hatirlatma[]; durum: Record<string, Kayit>; onCevap(seri: Seri, no: number, dogru: boolean): void; onHikaye(s: Seri): void; onKapat(): void };

/** Bugünün kısa tekrarı. Unutulan soru en sonda bir kez daha gelir. */
export function Tekrar({ liste, durum, onCevap, onHikaye, onKapat }: Props) {
  const [kuyruk, setKuyruk] = useState(() => liste.map((h) => ({ ...h, ikinci: false })));
  const [yer, setYer] = useState(0);
  const [bilinen, setBilinen] = useState(0);
  const h = kuyruk[yer];
  const ilk = liste.length;
  return (
    <div className="tekrar" style={h ? konuRengi(h.seri.topic) : undefined}>
      <header>
        <span className="noktalar" role="img" aria-label={h ? `Soru ${yer + 1}, toplam ${kuyruk.length}` : 'Bitti'}>
          {kuyruk.map((_, i) => (
            <i key={i} className={i === yer ? 'burada' : i < yer ? 'gecti' : ''} />
          ))}
        </span>
        <button className="ikon" onClick={onKapat} aria-label="Kapat">
          {Simge.kapat}
        </button>
      </header>
      {h ? (
        <HatirlaKarti
          key={yer}
          seri={h.seri}
          no={h.no}
          kayit={durum[h.seri.id]}
          onHikaye={() => onHikaye(h.seri)}
          onCevap={(dogru) => {
            if (!h.ikinci) {
              onCevap(h.seri, h.no, dogru);
              if (dogru) setBilinen((n) => n + 1);
              else setKuyruk((k) => [...k, { ...h, ikinci: true }]);
            }
          }}
          onSonra={() => setYer(yer + 1)}
        />
      ) : (
        <div className="bos">
          <span className="onay">{Simge.tamam}</span>
          <h2>Bugünlük bu kadar</h2>
          <p>
            {bilinen === ilk ? `${ilk} sorunun hepsi aklındaymış.` : `${ilk} sorudan ${bilinen} tanesi aklındaymış. Kalanı yarın yeniden sorarım.`} Hatırladıkların gittikçe daha seyrek gelir.
          </p>
          <button className="dugme" onClick={onKapat}>
            Okumaya dön
          </button>
        </div>
      )}
    </div>
  );
}
