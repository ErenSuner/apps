import { useEffect, useState } from 'react';
import type { Gorsel } from './tipler';

/** Wikimedia'nın hazır tuttuğu daha küçük boy: listelerde sayfa hızlı açılsın, veri az gitsin. */
const ufak = (y: string) => (/\/thumb\/.+\/960px-/.test(y) ? y.replace('/960px-', '/500px-') : undefined);

/** Kendi kopyayı gösterir; o yoksa asıl adresi dener, o da olmazsa yerini boş bırakır. */
export function Resim({ gorsel, alt = '', className = '', onHazir, lazy, kucuk }: { gorsel: Gorsel; alt?: string; className?: string; lazy?: boolean; kucuk?: boolean; onHazir?(img: HTMLImageElement): void }) {
  const [asama, setAsama] = useState(0);
  const src = [kucuk ? ufak(gorsel.file) : undefined, gorsel.file, gorsel.url?.startsWith('https://') ? gorsel.url : undefined].filter((y, i, l) => y && l.indexOf(y) === i)[asama];
  // İnternet yokken açılamayan görsel, bağlantı gelince yeniden denenir.
  const yok = !src;
  useEffect(() => {
    if (!yok) return;
    const dene = () => setAsama(0);
    addEventListener('online', dene);
    return () => removeEventListener('online', dene);
  }, [yok]);
  if (!src) return null;
  return (
    <img src={src} style={gorsel.focus ? { objectPosition: gorsel.focus } : undefined} alt={alt} className={className} decoding="async" draggable={false} loading={lazy ? 'lazy' : undefined}
      onLoad={(e) => onHazir?.(e.currentTarget)} onError={() => setAsama((a) => a + 1)} />
  );
}
