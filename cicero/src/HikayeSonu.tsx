import { HikayeKarti } from './HikayeKarti';
import { Simge } from './simgeler';
import type { Seri } from './tipler';

export function HikayeSonu({ seri, oneriler, onAc, onKapat }: { seri: Seri; oneriler: Seri[]; onAc?(s: Seri): void; onKapat?(): void }) {
  return (
    <div className="hikaye-sonu">
      <span className="onay">{Simge.biliyordum}</span>
      <h2>Hikâye bitti</h2>
      <p>{seri.title}</p>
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
        Kapat
      </button>
    </div>
  );
}
