import type { Dizi, Durum, Kayit, Seri } from '../tipler';

/**
 * Okuma kayıtlarının ve sonradan gelen serilerin durduğu yer.
 * Uygulamanın geri kalanı yalnızca bu arayüzü bilir; başka bir depo eklemek için bunu uygulamak yeter.
 */
export interface Depo {
  /** Kayıtlı okuma durumunun tamamı. */
  yukle(): Promise<Durum>;
  /** Tek bir serinin kaydını yazar. Çağıran beklemez, hata uygulamayı durdurmaz. */
  kaydet(seriId: string, kayit: Kayit): Promise<void>;
  /** Pakete gömülü olmayan, sonradan eklenmiş hikâyeler ve diziler. Yenisi geldikçe geri çağrı yinelenir. */
  yeniSeriler(gelince: (seriler: Seri[], diziler?: Dizi[]) => void): void;
}
