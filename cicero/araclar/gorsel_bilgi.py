"""Yeni serilerde yalnız Commons dosya adı verilen görsellerin adresini, yazarını ve lisansını doldurur.

GitHub Actions çalıştırır (cicero-gorsel.yml). Kartta image şöyle yazılır:
    {"commons": "File:Ad.jpg", "alt": "görselde ne var"}   (ad yerine sıralı bir liste de olur, uygun ilki alınır)
Lisans izinli değilse ya da dosya yoksa image.hata yazılır, kartı yazan düzeltir.
"""
import html, json, re, time, urllib.parse, urllib.request
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
ILETISIM = json.loads((KOK / "uygulama.json").read_text("utf8"))["gorselIletisim"]
UA = f"cicero-card-images/1.0 ({ILETISIM}) python-urllib"
LISANS = re.compile(r"(cc0|cc by(-sa)? \d|public domain|pd\b)", re.I)
TUR = {"image/jpeg", "image/png", "image/svg+xml", "image/webp"}


def duz(metin: str) -> str:
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", metin or "")).split())


def bilgi(ad: str) -> dict:
    ad = "File:" + re.sub(r"^(File|Dosya):", "", urllib.parse.unquote(ad)).replace("_", " ")
    sorgu = urllib.parse.urlencode({
        "action": "query", "format": "json", "formatversion": 2, "redirects": 1, "titles": ad,
        "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata",
    })
    istek = urllib.request.Request(f"https://commons.wikimedia.org/w/api.php?{sorgu}", headers={"User-Agent": UA})
    with urllib.request.urlopen(istek, timeout=30) as y:
        sayfa = json.load(y)["query"]["pages"][0]
    if not sayfa.get("imageinfo"):
        raise ValueError(f"{ad}: Commons'ta yok")
    b = sayfa["imageinfo"][0]
    m = {k: duz(str(v.get("value", ""))) for k, v in b.get("extmetadata", {}).items()}
    lisans = m.get("LicenseShortName", "")
    if not LISANS.match(lisans) or re.search(r"\b(NC|ND)\b", lisans):
        raise ValueError(f"{ad}: lisans uygun değil: {lisans or 'yazmıyor'}")
    if b["mime"] not in TUR:
        raise ValueError(f"{ad}: dosya türü uygun değil: {b['mime']}")
    if min(b["width"], b["height"]) < 400 and b["mime"] != "image/svg+xml":
        raise ValueError(f"{ad}: çok küçük: {b['width']}x{b['height']}")
    yazar = m.get("Artist") or m.get("Credit") or "Yazarı bilinmiyor"
    return {
        "url": b["url"].split("?")[0], "width": b["width"], "height": b["height"],
        "credit": yazar if len(yazar) <= 70 else yazar[:69].rstrip(" ,;") + "…",
        "license": "Kamu malı" if re.match(r"public domain|pd\b", lisans, re.I) else lisans,
        "sourceUrl": b["descriptionurl"],
    }


for yol in sorted((KOK / "uretim" / "cards").glob("*.json")):
    seri, degisti = json.loads(yol.read_text("utf8")), False
    for kart in seri["cards"]:
        im = kart["image"]
        if not im.get("commons") or im.get("url"):
            continue
        adaylar, hatalar = im["commons"], []
        for ad in [adaylar] if isinstance(adaylar, str) else adaylar:
            try:
                im.update(bilgi(ad), file=None, commons=ad)
                im.pop("hata", None)
                print("tamam", kart["id"], ad, im["license"])
                break
            except Exception as h:  # bir görsel yüzünden diğerleri durmasın
                hatalar.append(str(h))
            finally:
                time.sleep(1)
        else:
            im["hata"] = "; ".join(hatalar)
            print("OLMADI", kart["id"], im["hata"])
        degisti = True
    if degisti:
        yol.write_text(json.dumps(seri, ensure_ascii=False, indent=1) + "\n", "utf8")
