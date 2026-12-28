import { birlestir } from '../akis';
import type { Durum, Kayit, Seri } from '../tipler';
import type { Depo } from './depo';
import { YerelDepo } from './yerel';

type Belge = { id: string; exists: boolean; data(): unknown };
type Sorgu = { docs: Belge[] };
type Db = {
  collection(yol: string): {
    get(): Promise<Sorgu>;
    onSnapshot(geri: (s: Sorgu) => void, hata?: (e: unknown) => void): () => void;
  };
  doc(yol: string): { set(veri: unknown): Promise<void> };
};
declare global {
  interface Window {
    claude?: { use(ad: string): Promise<unknown> };
  }
}

const sureli = <T,>(is: Promise<T>, ms: number): Promise<T | null> =>
  Promise.race([is.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);

export function seriGecerliMi(v: unknown): v is Seri {
  const s = v as Seri;
  return (
    !!s && typeof s.id === 'string' && typeof s.topic === 'string' && Array.isArray(s.cards) && s.cards.length > 0 &&
    s.cards.every((k) => typeof k.id === 'string' && typeof k.title === 'string' && typeof k.body === 'string' && typeof k.image?.file === 'string')
  );
}

/**
 * Claude sayfasının kendi veritabanı.
 *   okuma/{seriId}   uygulama yazar, zamanlanmış görev okur
 *   seriler/{seriId} zamanlanmış görev yazar, uygulama okur
 * Telefondaki kopya her zaman önce yazılır; bağlantı koparsa bir sonraki açılışta tamamlanır.
 */
export class ClaudeDepo implements Depo {
  private yerel = new YerelDepo();
  private db: Promise<Db | null>;
  private bekleyen = new Map<string, Kayit>();
  private yaziyor = false;

  constructor() {
    this.db = (window.claude?.use('db') as Promise<Db | null> | undefined)?.catch(() => null) ?? Promise.resolve(null);
  }

  async yukle(): Promise<Durum> {
    const yerel = await this.yerel.yukle();
    const uzak = await sureli(this.db.then((db) => db?.collection('okuma').get() ?? null), 4000);
    if (!uzak) return yerel;
    const birlesik: Durum = { ...yerel };
    const uzaktaki = new Map(uzak.docs.map((d) => [d.id, d.data() as Kayit]));
    for (const [id, k] of uzaktaki) birlesik[id] = birlestir(k, yerel[id]);
    for (const [id, k] of Object.entries(birlesik)) {
      await this.yerel.kaydet(id, k);
      const u = uzaktaki.get(id);
      const eksik = !u || u.okunan.length < k.okunan.length || Object.keys(u.tepki).length < Object.keys(k.tepki).length || (!!k.soru && !u.soru) || (!!k.bitti && !u.bitti);
      if (eksik) this.siraya(id, k);
    }
    return birlesik;
  }

  async kaydet(seriId: string, kayit: Kayit) {
    await this.yerel.kaydet(seriId, kayit);
    this.siraya(seriId, kayit);
  }

  yeniSeriler(gelince: (seriler: Seri[]) => void) {
    void this.db.then((db) =>
      db?.collection('seriler').onSnapshot(
        (s) => gelince(s.docs.map((d) => d.data()).filter(seriGecerliMi)),
        () => {},
      ),
    );
  }

  private siraya(id: string, kayit: Kayit) {
    this.bekleyen.set(id, kayit);
    if (!this.yaziyor) void this.bosalt();
  }

  /** Belge başına tek yazma: art arda kaydırmalar tek kayıtta toplanır. */
  private async bosalt() {
    this.yaziyor = true;
    const db = await this.db;
    let hata = 0;
    while (db && this.bekleyen.size && hata < 3) {
      await new Promise((r) => setTimeout(r, hata ? 5000 : 800));
      const [id, kayit] = this.bekleyen.entries().next().value!;
      this.bekleyen.delete(id);
      try {
        await db.doc(`okuma/${id}`).set(JSON.parse(JSON.stringify(kayit)));
        hata = 0;
      } catch {
        hata++;
        if (!this.bekleyen.has(id)) this.bekleyen.set(id, kayit);
      }
    }
    this.yaziyor = false;
  }
}
