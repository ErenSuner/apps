# Cicero

Kaydırarak okunan Türkçe genel kültür: bölüm bölüm ilerleyen diziler, kısa hikâyeler ve unutmamak için kısa tekrar. React, TypeScript, Vite.

- `uygulama.json`: görünen ad, renk, Wikimedia'ya verilen iletişim adresi. Ad yalnızca burada yazılır.
- `src/akis.ts`: akışın sırası, dizide sıradaki bölüm. `src/zevk.ts`: beğenilere göre puan. `src/oneri.ts`: önerilerin seçilmesi ve eskimesi. `src/tekrar.ts`: aralıklı tekrar (1, 3, 7, 16, 35, 90, 180 gün, günde en çok beş soru). Testleri `test/` içinde.
- `src/App.tsx` ekranların çatısı: `Bugun.tsx` (açılış: devam, tekrar, öneriler), `Diziler.tsx` (liste ve bölüm zinciri), `Okuyucu.tsx` (akış, tek hikâye, dizi bölümleri), `Gecis.tsx` (iki hikâyenin arasındaki sayfa), `Hatirla.tsx` (kısa tekrar), `Kesfet.tsx` (arama, konular), `Kitaplik.tsx` (okunanlar, görünüm). Android geri tuşu açık katmanı kapatır.
- `src/depo/`: okuma kayıtlarının yeri. `depo.ts` arayüz, `yerel.ts` telefon, `uygulama.ts` kurulu uygulama (kaydın bir kopyasını kapalı bir Supabase tablosuna yazar, yeni hikâyeleri oradan alır; depo kapalıyken de çalışır), `claude.ts` Claude sayfasının veritabanı. Yayındaki sayfayı denerken `#deneme` ile aç: o tarayıcı hiçbir okuma göndermez.
- `src/kurulum.ts` ve `public/sw.js`: ana ekrana ekleme, internetsiz okuma, sürümün kendiliğinden yenilenmesi.
- `public/kartlar/`: seriler ve görseller. `araclar/kartlari_al.py` listeyi üretir, `araclar/gorsel_bilgi.py` yazar ve lisansı doldurur, `araclar/gorsel_indir.py` görselleri indirir (GitHub Actions).
- `araclar/seri_hazirla.py`: yazılan hikâyeyi, bölümü ya da diziyi denetler ve depoya konacak SQL'i hazırlar. Yeni seriler depodan gelir, bu klasöre eklenmez.
- `uretim/`: yeni kart üretimi. `yenileme.md` zamanlanmış çalışmanın adımları, `yazim-rehberi.md` yazım kuralları. `cards/` ve `sayfadaki.txt` uygulamayla gelen serilerin kaynağı.

```
npm ci
npm test
npm run build         # GitHub Pages için, dist/
npm run build:claude  # Claude sayfası için, dist-claude/
```
