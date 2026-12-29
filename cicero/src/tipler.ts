/** width, height: yer önceden ayrılsın diye. focus: kırpılınca görünmesi gereken yer. tam: hiç kırpılmasın (harita, belge).
 * file: uygulamanın kendi kopyası. url: kopya yoksa denenecek Wikimedia adresi. */
export type Gorsel = { file: string; url?: string; alt: string; credit?: string; license?: string; sourceUrl?: string; width?: number; height?: number; focus?: string; tam?: boolean };
export type Kart = { id: string; title: string; body: string; image: Gorsel };
export type Soru = { text: string; options: string[]; answer: number; explain: string };
export type Seri = {
  id: string;
  topic: string;
  title: string;
  cards: Kart[];
  sources: string[];
  /** Okuyunca ne öğrenileceği, tek cümle. */
  ozet?: string;
  /** Zevki öğrenmek için ince konular: "yunan mitolojisi" gibi. */
  etiket?: string[];
  /** 3 herkesin bilmesi beklenen, 1 tek bir olay ya da merak. */
  agirlik?: number;
  /** Günler sonra akıldan sorulacaklar. */
  hatirla?: { soru: string; cevap: string }[];
  /** Eski hikâyelerin şıklı sorusu; hatirla yoksa bundan yapılır. */
  question?: Soru;
  /** Bir dizinin bölümüyse dizinin kimliği ve bölümün sırası. */
  dizi?: string;
  sira?: number;
  /** Bölümde ne olduğu, bir iki cümle; okuduktan sonra hatırlatmak için. */
  olan?: string;
  /** Depodan sonradan gelen hikâyenin eklendiği an. */
  eklendi?: string;
  /** Depodaki son düzeltmenin anı. */
  guncellendi?: string;
};
/** Dizide adı geçen kişi: metinde yazıldığı gibi adı, kim olduğu, ilk çıktığı bölüm. */
export type Kisi = { ad: string; kim: string; bolum: number };
/** Bölüm bölüm okunan uzun seri. Listedeki her bölüm yazılmış olmayabilir. */
export type Dizi = { id: string; topic: string; title: string; ozet: string; etiket?: string[]; agirlik?: number; kapak: Gorsel; bolumler: { id: string; title: string }[]; kisiler?: Kisi[]; sources: string[]; eklendi?: string };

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
  /** Bütün hikâye (ya da dizi) için: beğendim 1, beğenmedim -1. */
  begeni?: 1 | -1;
  /** Öneri olarak kaç ayrı girişte görüldüğü; açılmadan eskiyince elenir. */
  oneri?: { n: number; ilk: string; elendi?: string };
  /** Soru sırasına göre: [kaçıncı aralıkta, sıradaki gün, son sorulduğu gün, son cevap doğru muydu]. */
  tekrar?: Record<string, [number, string, string, 0 | 1]>;
};
export type Durum = Record<string, Kayit>;

export type Oge =
  | { tip: 'kart'; seri: Seri; sira: number }
  /** Yeni bir girişin ilk ekranı: devam, kısa tekrar, öneriler. */
  | { tip: 'bugun' }
  | { tip: 'soru'; seri: Seri; no: number }
  /** Hikâyenin bittiğini ve sıradakini gösteren ara sayfa. Kart değildir, okuma sayılmaz. */
  | { tip: 'gecis'; seri: Seri }
  | { tip: 'bitti'; seri: Seri }
  | { tip: 'son' };
