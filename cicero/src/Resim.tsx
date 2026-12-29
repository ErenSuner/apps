import { useEffect, useRef, useState } from 'react';
import type { Gorsel } from './tipler';

/** Wikimedia'nın hazır tuttuğu daha küçük boy: listelerde sayfa hızlı açılsın, veri az gitsin. */
const ufak = (y: string) => (/\/thumb\/.+\/960px-/.test(y) ? y.replace('/960px-', '/500px-') : undefined);

/** Commons'ta adı değişen dosyayı eski adından bulan adres; asıl adres açılmadığında son çare. */
const adindan = (g: Gorsel) => {
  const ad = g.sourceUrl?.match(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:([^?#]+)$/)?.[1];
  return ad && `https://commons.wikimedia.org/wiki/Special:FilePath/${ad}?width=960`;
};

/** Wikimedia arada bir kısa süre "yavaşla" der; açılmayan görsel bu aralarla yeniden denenir. */
const YENIDEN_MS = [3000, 12_000, 45_000];

/** Kendi kopyayı gösterir; o yoksa asıl adresi dener, o da olmazsa yerini boş bırakır. */
export function Resim({ gorsel, alt = '', className = '', onHazir, lazy, kucuk }: { gorsel: Gorsel; alt?: string; className?: string; lazy?: boolean; kucuk?: boolean; onHazir?(img: HTMLImageElement): void }) {
  const [asama, setAsama] = useState(0);
  const deneme = useRef(0);
  const src = [kucuk ? ufak(gorsel.file) : undefined, gorsel.file, gorsel.url?.startsWith('https://') ? gorsel.url : undefined, adindan(gorsel)].filter((y, i, l) => y && l.indexOf(y) === i)[asama];
  // Açılamayan görsel biraz sonra ve bağlantı gelince yeniden denenir.
  const yok = !src;
  useEffect(() => {
    if (!yok) return;
    const dene = () => setAsama(0);
    addEventListener('online', dene);
    const ara = YENIDEN_MS[deneme.current++];
    const z = ara && setTimeout(dene, ara);
    return () => {
      removeEventListener('online', dene);
      clearTimeout(z);
    };
  }, [yok]);
  if (!src) return null;
  return (
    <img src={src} style={gorsel.focus ? { objectPosition: gorsel.focus } : undefined} alt={alt} className={className} decoding="async" draggable={false} loading={lazy ? 'lazy' : undefined}
      onLoad={(e) => onHazir?.(e.currentTarget)} onError={() => setAsama((a) => a + 1)} />
  );
}
