"""Bitmiş bir seriyi denetler ve depoya konacak SQL'i yazar. Ağa çıkmaz.

    python3 araclar/seri_hazirla.py SERI.json

Kartta image, Commons dosya sayfasında görülenlerle yazılır:
    {"commons": "File:Ad.jpg", "width": 2129, "height": 2657, "credit": "...", "license": "CC BY 3.0", "alt": "..."}
Dikey görselde önemli yer ortada değilse "focus": "50% 20%" eklenir. Adresleri bu betik dosya adından hesaplar.
"""
import hashlib, json, re, sys, urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # python3 -I ile de çalışsın
from kurallar import denetle

KOK = Path(__file__).resolve().parent.parent
TEMEL = "https://upload.wikimedia.org/wikipedia/commons/"
EN = 960  # Wikimedia'nın hazır tuttuğu genişliklerden biri
hata = []


def gorsel(kid: str, im: dict) -> dict:
    ad = re.sub(r"^(File|Dosya):", "", im["commons"]).strip().replace(" ", "_")
    ad = ad[:1].upper() + ad[1:]
    uzanti = ad.rsplit(".", 1)[-1].lower()
    en, boy = int(im["width"]), int(im["height"])
    if uzanti not in ("jpg", "jpeg", "png", "svg", "webp"):
        hata.append(f"{kid}: dosya türü uygun değil: {uzanti}")
    if len(ad.encode()) > 150:
        hata.append(f"{kid}: dosya adı çok uzun, başka görsel seç")
    if min(en, boy) < 400 and uzanti != "svg":
        hata.append(f"{kid}: görsel çok küçük: {en}x{boy}")
    lisans = re.sub(r"\s+", " ", im["license"]).strip()
    if re.match(r"(public domain|pd\b)", lisans, re.I):
        lisans = "Kamu malı"
    if not re.match(r"(Kamu malı$|CC0|CC BY(-SA)? \d)", lisans):
        hata.append(f"{kid}: lisans uygun değil: {lisans}")
    if not im.get("alt", "").strip() or not im.get("credit", "").strip():
        hata.append(f"{kid}: alt ya da credit boş")
    if "focus" in im and not re.fullmatch(r"\d{1,3}% \d{1,3}%", im["focus"]):
        hata.append(f"{kid}: focus '50% 20%' biçiminde olmalı")
    ozet = hashlib.md5(ad.encode()).hexdigest()
    yol = f"{ozet[0]}/{ozet[:2]}/{urllib.parse.quote(ad, safe=chr(33) + '$()*,;:@')}"
    kucuk = uzanti == "svg" or en > EN
    son = yol.rsplit("/", 1)[-1] + (".png" if uzanti == "svg" else "")
    credit = " ".join(im["credit"].split())
    return {
        "url": f"{TEMEL}thumb/{yol}/{EN}px-{son}" if kucuk else TEMEL + yol,
        "alt": im["alt"].strip(), "width": en, "height": boy,
        "credit": credit if len(credit) <= 70 else credit[:69].rstrip(" ,;") + "…", "license": lisans,
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:" + urllib.parse.quote(ad, safe="()*,;:@"),
        **({"focus": im["focus"]} if "focus" in im else {}),
    }


yol = Path(sys.argv[1])
s = json.loads(yol.read_text("utf8"))
if not re.fullmatch(r"[a-z0-9-]{3,60}", s["id"]):
    hata.append("id küçük harf, rakam ve kısa çizgiden oluşmalı")
if s["id"] in {x["id"] for x in json.loads((KOK / "public" / "kartlar" / "kartlar.json").read_text("utf8"))}:
    hata.append("bu id var, başka id seç")
if len(s["cards"]) not in (5, 6):
    hata.append(f"{len(s['cards'])} kart var, 5 ya da 6 olmalı")
if len(s.get("sources", [])) < 2:
    hata.append("en az 2 kaynak gerekli")
q = s["question"]
if len(q["options"]) != 4 or not 0 <= q["answer"] < 4 or not q["explain"].strip():
    hata.append("soru: 4 şık, 0-3 arası answer ve explain gerekli")
kartlar = []
for i, k in enumerate(s["cards"], 1):
    kid = f"{s['id']}-{i}"
    baslik, metin = k["title"].strip(), k["body"].strip()
    hata += [f"{kid}: {h}" for h in denetle(baslik, metin)]
    kartlar.append({"id": kid, "title": baslik, "body": metin, "image": gorsel(kid, k["image"])})
if len({k["image"]["url"] for k in kartlar}) < len(kartlar):
    hata.append("aynı görsel iki kartta kullanılmış")
if hata:
    sys.exit("DÜZELT:\n" + "\n".join(hata))
metin = json.dumps({"id": s["id"], "topic": s["topic"], "title": s["title"], "cards": kartlar, "question": q, "sources": s["sources"]}, ensure_ascii=False, separators=(",", ":"))
if "$cicero$" in metin:
    sys.exit("DÜZELT:\nmetinde $cicero$ geçiyor")
sql = f"select ozel.ekle($cicero${metin}$cicero$, '{hashlib.md5(metin.encode()).hexdigest()}');"
yol.with_suffix(".sql").write_text(sql, "utf8")
print("Tarayıcıda açılıp bakılacak görseller:")
print("\n".join(f"{k['id']}: {k['image']['url']}  ({k['image']['alt']})" for k in kartlar))
print("SQL:", yol.with_suffix(".sql"), len(sql), "karakter")
