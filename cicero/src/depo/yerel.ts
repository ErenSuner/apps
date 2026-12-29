import type { Dizi, Durum, Kayit, Seri } from '../tipler';
import type { Depo } from './depo';

const ANAHTAR = 'kartlar.durum.v1';

/** Telefondaki depo. localStorage kapalıysa yalnızca açık oturum boyunca hatırlar. */
export class YerelDepo implements Depo {
  private durum: Durum = {};

  constructor() {
    try {
      this.durum = JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}');
    } catch {
      this.durum = {};
    }
  }
  protected kayit(id: string): Kayit | undefined {
    return this.durum[id];
  }
  async yukle() {
    return this.durum;
  }
  async kaydet(seriId: string, kayit: Kayit) {
    this.durum = { ...this.durum, [seriId]: kayit };
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify(this.durum));
    } catch {
      /* gizli sekme ya da dolu depo: bellekteki kopya yeter */
    }
  }
  yeniSeriler(_gelince: (seriler: Seri[], diziler?: Dizi[]) => void) {}
}
