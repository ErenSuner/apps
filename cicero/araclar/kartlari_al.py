"""Yazılan serileri denetler ve uygulamanın okuduğu tek dosyayı (public/kartlar/kartlar.json) üretir.

    python3 araclar/kartlari_al.py [KAYNAK_KLASORU] [--bastan]

KAYNAK_KLASORU (verilmezse uretim/) içinde cards/*.json beklenir. Kaynağa dokunmaz. Önceden alınmış seriler kalır;
--bastan verilirse liste yalnızca kaynaktakilerden yeniden kurulur. Görselleri gorsel_indir.py indirir.
"""
import hashlib, json, sys
from pathlib import Path

kok = Path(__file__).resolve().parent.parent
verilen = [a for a in sys.argv[1:] if not a.startswith("--")]
kaynak = Path(verilen[0]) if verilen else kok / "uretim"
hedef = kok / "public" / "kartlar"
# Sayfanın içinde gelen seriler. Zamanlanmış çalışma (uretim/) bunların üstüne yazamaz.
KORUNAN = set() if verilen else set((kok / "uretim" / "sayfadaki.txt").read_text("utf8").split())
(hedef / "gorsel").mkdir(parents=True, exist_ok=True)
# Kırpılınca görünmesi gereken yer: kart kimliği -> "x% y%".
ODAK = json.loads((Path(__file__).parent / "odak.json").read_text("utf8"))
IZINLI = "https://upload.wikimedia.org/"

seriler, atlanan, bekleyen, uyari, kimlikler = [], [], [], [], set()


def denetle(kid: str, baslik: str, metin: str) -> None:
    """Yazım rehberindeki sayılabilir sınırlar."""
    paragraf, kelime = metin.count("\n\n") + 1, len(metin.split())
    for kotu, ne in (
        (len(baslik) > 67, f"başlık {len(baslik)} karakter"),
        (len(metin) > 750, f"metin {len(metin)} karakter"),
        (not 70 <= kelime <= 110, f"{kelime} kelime"),
        (paragraf not in (2, 3), f"{paragraf} paragraf"),
        (any(c in baslik + metin for c in "—–!"), "uzun tire ya da ünlem var"),
    ):
        if kotu:
            uyari.append(f"{kid}: {ne}")


for yol in sorted((kaynak / "cards").glob("*.json")):
    try:
        s = json.loads(yol.read_text("utf8"))
        if not isinstance(s, dict) or "cards" not in s:
            continue
        if s["id"] in KORUNAN:
            raise ValueError("bu kimlik sayfadaki eski bir serinin, başka kimlik seç")
        kartlar, bilgisiz = [], []
        for i, k in enumerate(s["cards"], 1):
            kid = str(k.get("id") or i)
            if not kid.startswith(s["id"]):
                kid = f"{s['id']}-{kid}"
            if kid in kimlikler:
                raise ValueError(f"yinelenen kart kimliği: {kid}")
            kimlikler.add(kid)
            denetle(kid, k["title"].strip(), k["body"].strip())
            im = k["image"]
            url = im.get("url") or ""
            if im.get("commons") and not url:
                bilgisiz.append(f"{kid}: {im.get('hata') or 'görsel bilgisi GitHub üzerinde doldurulacak'}")
                continue
            bilgi = {a: im[a] for a in ("alt", "credit", "license", "sourceUrl", "width", "height") if im.get(a)}
            if kid in ODAK:
                bilgi["focus"] = ODAK[kid]
            if url.startswith(IZINLI):
                # Fotoğraf: gorsel_indir.py bu adla kaydeder.
                gorsel = {"file": f"kartlar/gorsel/{hashlib.sha256(url.encode()).hexdigest()[:14]}.webp", "url": url}
            elif not url and im.get("file"):
                # Kendi çizimimiz: kaynaktaki SVG olduğu gibi alınır, adı içeriğe bağlıdır.
                cizim = kaynak / "images" / Path(im["file"]).name
                if cizim.suffix != ".svg" or not cizim.is_file():
                    raise ValueError(f"{kid}: çizim bulunamadı: {im['file']}")
                veri = cizim.read_bytes()
                ad = f"{hashlib.sha256(veri).hexdigest()[:14]}.svg"
                (hedef / "gorsel" / ad).write_bytes(veri)
                gorsel = {"file": f"kartlar/gorsel/{ad}"}
                bilgi.setdefault("width", 800), bilgi.setdefault("height", 1000)
            else:
                raise ValueError(f"{kid}: görsel ne Wikimedia adresi ne de çizim")
            kartlar.append({"id": kid, "title": k["title"].strip(), "body": k["body"].strip(), "image": {**gorsel, **bilgi}})
        if bilgisiz:
            bekleyen += bilgisiz
            continue
        q = s["question"]
        if not 0 <= q["answer"] < len(q["options"]):
            raise ValueError("sorunun doğru şıkkı listede yok")
        seriler.append({"id": s["id"], "topic": s["topic"], "title": s["title"], "cards": kartlar, "question": q, "sources": s.get("sources", [])})
    except (KeyError, ValueError, TypeError) as h:
        atlanan.append(f"{yol.name}: {h!r}")

liste = hedef / "kartlar.json"
if liste.exists() and "--bastan" not in sys.argv:
    gelen = {s["id"]: s for s in seriler}
    eski = [gelen.pop(s["id"], s) for s in json.loads(liste.read_text("utf8"))]
    seriler = eski + list(gelen.values())
liste.write_text("[\n" + ",\n".join(json.dumps(s, ensure_ascii=False) for s in seriler) + "\n]\n", "utf8")
eksik = [k["image"]["file"] for s in seriler for k in s["cards"] if not (hedef.parent / k["image"]["file"]).exists()]
print(f"{len(seriler)} seri, {sum(len(s['cards']) for s in seriler)} kart, {len({s['topic'] for s in seriler})} konu, inmemiş görsel: {len(eksik)}")
print("\n".join(["ATLANAN:"] + atlanan) if atlanan else "atlanan yok")
if bekleyen:
    print("\n".join(["GÖRSEL BEKLEYEN:"] + bekleyen))
if uyari:
    print("\n".join(["DÜZELT:"] + uyari))
