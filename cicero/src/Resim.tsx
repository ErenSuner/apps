import { useEffect, useState } from 'react';
import type { Gorsel } from './tipler';

/** Kendi kopyayı gösterir; o yoksa asıl adresi dener, o da olmazsa yerini boş bırakır. */
export function Resim({ gorsel, alt = '', className = '', onHazir, lazy }: { gorsel: Gorsel; alt?: string; className?: string; lazy?: boolean; onHazir?(img: HTMLImageElement): void }) {
  const [asama, setAsama] = useState(0);
  const src = asama === 0 ? gorsel.file : asama === 1 && gorsel.url?.startsWith('https://') ? gorsel.url : undefined;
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
