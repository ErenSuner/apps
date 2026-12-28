# Cicero

Kaydırarak okunan, şaşırtan ve öğreten Türkçe bilgi kartları. React, TypeScript, Vite.

- `uygulama.json`: görünen ad, renk, Wikimedia'ya verilen iletişim adresi. Ad yalnızca burada yazılır.
- `src/akis.ts`: hangi serinin ne zaman geleceği, hatırlama soruları. Testi `test/` içinde.
- `src/depo/`: okuma kayıtlarının yeri. `depo.ts` arayüz, `yerel.ts` telefon, `paylasan.ts` kurulu uygulama (istenirse kişinin kendi gizli Google Formuna özet gönderir), `claude.ts` Claude sayfasının veritabanı.
- `src/kurulum.ts` ve `public/sw.js`: ana ekrana ekleme, internetsiz okuma, sürümün kendiliğinden yenilenmesi.
- `public/kartlar/`: seriler ve görseller. `araclar/kartlari_al.py` listeyi üretir, `araclar/gorsel_bilgi.py` yazar ve lisansı doldurur, `araclar/gorsel_indir.py` görselleri indirir (GitHub Actions).
- `araclar/durum.py`: ne kadar okunduğunu ve kaç yeni seri gerektiğini söyler.
- `uretim/`: yeni kart üretimi. `yenileme.md` zamanlanmış çalışmanın adımları, `yazim-rehberi.md` yazım kuralları, `cards/` yeni seriler, `calismalar.csv` günlük. `sayfadaki.txt` sayfanın kendi içindeki seriler, sayfa yeniden derlenince güncellenir.

```
npm ci
npm test
npm run build         # GitHub Pages için, dist/
npm run build:claude  # Claude sayfası için, dist-claude/
```
