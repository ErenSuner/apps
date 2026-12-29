import { Simge } from './simgeler';

type Deger = 1 | -1 | undefined;
export type BegeniYaz = (id: string, b: 1 | -1) => void;

/** Tek dokunuşluk iki işaret. Aynısına yeniden dokununca geri alınır. */
export function Begeni({ id, ad, deger, sade = false, onBegeni }: { id: string; ad: string; deger: Deger; sade?: boolean; onBegeni: BegeniYaz }) {
  const dugme = (b: 1 | -1, yazi: string) => (
    <button
      aria-pressed={deger === b}
      aria-label={sade ? `${ad}: ${yazi}` : undefined}
      onClick={(e) => {
        e.stopPropagation();
        navigator.vibrate?.(b === 1 ? [10, 40, 18] : 10);
        onBegeni(id, b);
      }}
    >
      {b === 1 ? Simge.begen : Simge.begenme}
      {!sade && yazi}
    </button>
  );
  return (
    <div className={`begeni${sade ? ' sade' : ''}`} role="group" aria-label={`${ad} nasıldı?`}>
      {dugme(1, 'Beğendim')}
      {dugme(-1, 'Beğenmedim')}
    </div>
  );
}
