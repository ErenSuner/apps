/** width, height: yer önceden ayrılsın diye. focus: kırpılınca görünmesi gereken yer.
 * file: uygulamanın kendi kopyası. url: kopya yoksa denenecek Wikimedia adresi. */
export type Gorsel = { file: string; url?: string; alt: string; credit?: string; license?: string; sourceUrl?: string; width?: number; height?: number; focus?: string };
export type Kart = { id: string; title: string; body: string; image: Gorsel };
export type Soru = { text: string; options: string[]; answer: number; explain: string };
export type Seri = { id: string; topic: string; title: string; cards: Kart[]; question: Soru; sources: string[]; /** Depodan sonradan gelen hikâyenin eklendiği an. */ eklendi?: string };

export type Tepki = 'sasirtti' | 'biliyordum' | 'sikti';
export type SoruCevabi = { secim: number; dogru: boolean; zaman: string };
/** Bir serinin okuma kaydı. Depoda seri başına tek belge olarak durur. */
export type Kayit = {
  okunan: string[];
  tepki: Record<string, Tepki>;
  basladi?: string;
  bitti?: string;
  /** Okunmadan geçildiği an. Hikâye okunmuş sayılmaz, sıranın sonuna gider. */
  gecildi?: string;
  soru?: SoruCevabi;
};
export type Durum = Record<string, Kayit>;

export type Oge =
  | { tip: 'kart'; seri: Seri; sira: number }
  | { tip: 'soru'; seri: Seri }
  /** Hikâyenin bittiğini ve sıradakini gösteren ara sayfa. Kart değildir, okuma sayılmaz. */
  | { tip: 'gecis'; seri: Seri }
  | { tip: 'bitti'; seri: Seri }
  | { tip: 'son' };
