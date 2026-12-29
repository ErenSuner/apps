import type { Dizi, Gorsel, Seri } from '../tipler';
import { seriGecerliMi } from './claude';

/**
 * Depodan gelen hikâye ve dizilerin telefondaki arşivi. Hepsi bir kez iner, sonra yalnız yeniler ve düzeltilenler istenir;
 * böylece yüzlerce hikâyeyle de açılış hızlıdır ve internet olmadan her şey okunur.
 */
const KUTU = 'arsiv-v1';
const ADRES = './arsiv.json';
const SAYFA = 200;
/** Aynı anda yazılan kayıtlar atlanmasın diye son alınandan biraz öncesi yeniden istenir. */
const GERI_MS = 5 * 60_000;

type Satir<T> = { id: string; veri: T; eklendi: string; guncellendi: string };
type Tablo<T> = Record<string, Satir<T>>;
export type Arsiv = { seriler: Tablo<Seri>; diziler: Tablo<Dizi> };
type Getir = (yol: string) => Promise<unknown[]>;

export const bosArsiv = (): Arsiv => ({ seriler: {}, diziler: {} });

export async function arsiviOku(): Promise<Arsiv> {
  try {
    const y = await (await caches.open(KUTU)).match(ADRES);
    const a = (await y?.json()) as Arsiv | undefined;
    return a?.seriler && a.diziler ? a : bosArsiv();
  } catch {
    return bosArsiv();
  }
}
async function arsiviYaz(a: Arsiv) {
  try {
    await (await caches.open(KUTU)).put(ADRES, new Response(JSON.stringify(a), { headers: { 'content-type': 'application/json' } }));
  } catch {
    /* yer yok ya da kapalı: bir dahaki açılışta yeniden iner */
  }
}

async function tabloyuTazele<T>(ad: string, eski: Tablo<T>, getir: Getir): Promise<Tablo<T> | null> {
  const yeni = { ...eski };
  let son = Object.values(eski).reduce((t, s) => (s.guncellendi > t ? s.guncellendi : t), '');
  if (son) son = new Date(Date.parse(son) - GERI_MS).toISOString();
  let degisti = false;
  for (let sayfa = 0; ; sayfa++) {
    const suzgec = son ? `&guncellendi=gte.${encodeURIComponent(son)}` : '';
    const satirlar = (await getir(`${ad}?select=id,veri,eklendi,guncellendi&order=guncellendi,id&limit=${SAYFA}&offset=${sayfa * SAYFA}${suzgec}`)) as Satir<T>[];
    for (const s of satirlar)
      if (yeni[s.id]?.guncellendi !== s.guncellendi) {
        yeni[s.id] = s;
        degisti = true;
      }
    if (satirlar.length < SAYFA) break;
  }
  // Yayından kaldırılan telefondan da kalkar.
  const var_ = new Set<string>();
  for (let sayfa = 0; ; sayfa++) {
    const idler = (await getir(`${ad}?select=id&order=id&limit=1000&offset=${sayfa * 1000}`)) as { id: string }[];
    idler.forEach((x) => var_.add(x.id));
    if (idler.length < 1000) break;
  }
  if (var_.size)
    for (const id of Object.keys(yeni))
      if (!var_.has(id)) {
        delete yeni[id];
        degisti = true;
      }
  return degisti ? yeni : null;
}

/** Arşivi depoyla eşitler. Değişen bir şey yoksa null döner. Ağ hatasında eski arşiv olduğu gibi kalır. */
export async function arsiviTazele(eski: Arsiv, getir: Getir): Promise<Arsiv | null> {
  const [seriler, diziler] = await Promise.all([tabloyuTazele('seriler', eski.seriler, getir), tabloyuTazele('diziler', eski.diziler, getir)]);
  if (!seriler && !diziler) return null;
  const yeni = { seriler: seriler ?? eski.seriler, diziler: diziler ?? eski.diziler };
  await arsiviYaz(yeni);
  return yeni;
}

const gorsel = (g: Gorsel): Gorsel => ({ ...g, file: g?.file || g?.url || '' });
const sirayla = <T,>(t: Tablo<T>) => Object.values(t).sort((a, b) => (a.eklendi < b.eklendi ? -1 : 1));

export function arsivdekiler(a: Arsiv): { seriler: Seri[]; diziler: Dizi[] } {
  return {
    seriler: sirayla(a.seriler)
      .map(({ veri, eklendi, guncellendi }) => ({ ...veri, eklendi, guncellendi, cards: veri?.cards?.map((k) => ({ ...k, image: gorsel(k.image) })) }))
      .filter(seriGecerliMi),
    diziler: sirayla(a.diziler)
      .map(({ veri, eklendi }) => ({ ...veri, eklendi, kapak: gorsel(veri?.kapak) }))
      .filter((d) => d.id && d.title && d.topic && d.bolumler?.length),
  };
}
