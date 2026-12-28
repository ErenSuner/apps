"""Bitmiş bir seriyi sayfanın veritabanına konacak hale getirir.

    python3 -I araclar/veritabani.py ID                         yüklenecek görselleri sırayla yazar
    python3 -I araclar/veritabani.py ID CIKTI.json URL1 URL2 …  aynı sıradaki yükleme adresleriyle belgeyi yazar
"""
import json, sys
from pathlib import Path

kok = Path(__file__).resolve().parent.parent
public = kok / "public"
yeni_dosya = kok / "uretim" / "cards" / f"{Path(sys.argv[1]).name}.json"
if yeni_dosya.is_file():
    hata = [k["image"]["hata"] for k in json.loads(yeni_dosya.read_text("utf8"))["cards"] if k["image"].get("hata")]
    if hata:
        sys.exit("başka görsel seç: " + "; ".join(hata))
seri = next((s for s in json.loads((public / "kartlar" / "kartlar.json").read_text("utf8")) if s["id"] == sys.argv[1]), None)
if not seri:
    sys.exit("seri henüz listede yok, görsel bilgisi bekleniyor olabilir")
dosyalar = list(dict.fromkeys(k["image"]["file"] for k in seri["cards"]))
eksik = [d for d in dosyalar if not (public / d).is_file()]
if eksik:
    sys.exit("görseli eksik, bu seri şimdi konmaz: " + ", ".join(eksik))
if len(sys.argv) == 2:
    print("\n".join(str(public / d) for d in dosyalar))
    sys.exit()

adres = sys.argv[3:]
if len(adres) != len(dosyalar) or not all(a.startswith("/_blob/") for a in adres):
    sys.exit(f"{len(dosyalar)} tane /_blob/ adresi gerekli")
yeni = dict(zip(dosyalar, adres))
for k in seri["cards"]:
    k["image"]["file"] = yeni[k["image"]["file"]]
    k["image"].pop("url", None)
Path(sys.argv[2]).write_text(json.dumps(seri, ensure_ascii=False), "utf8")
print("yazıldı:", sys.argv[2])
