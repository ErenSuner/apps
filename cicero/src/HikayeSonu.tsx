import { HikayeKarti } from './HikayeKarti';
import { Simge } from './simgeler';
import type { Dizi, Seri } from './tipler';

type Props = { seri: Seri; dizi?: Dizi; oneriler: Seri[]; onAc?(s: Seri): void; onKapat?(): void };

export function HikayeSonu({ seri, dizi, oneriler, onAc, onKapat }: Props) {
  const sonBolum = dizi && seri.sira === dizi.bolumler.length;
  return (
    <div className="hikaye-sonu">
      <span className="onay">{Simge.tamam}</span>
      <h2>{!dizi ? 'Hikâye bitti' : sonBolum ? 'Seriyi bitirdin' : 'Şimdilik buraya kadar'}</h2>
      <p>{!dizi ? seri.title : sonBolum ? dizi.title : `${dizi.bolumler[seri.sira!]?.title ?? 'Sıradaki bölüm'} yazılıyor, hazır olunca burada olacak.`}</p>
      {oneriler.length > 0 && (
        <>
          <h3>Sıradaki için</h3>
          <div className="izgara">
            {oneriler.map((s) => (
              <HikayeKarti key={s.id} seri={s} onAc={() => onAc?.(s)} />
            ))}
          </div>
        </>
      )}
      <button className="dugme" onClick={onKapat}>
        {dizi ? 'Bölümlere dön' : 'Kapat'}
      </button>
    </div>
  );
}
