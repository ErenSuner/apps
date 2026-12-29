"""Bitmiş bir hikâyeyi, dizi bölümünü ya da diziyi denetler ve depoya konacak SQL'i yazar. Ağa çıkmaz.

    python3 araclar/seri_hazirla.py DOSYA.json [--degistir]

Dosyanın alanları yazım rehberinde. İçinde "bolumler" varsa dizidir. --degistir, yayındaki aynı kimliği düzeltir.

Kartta image, Commons dosya sayfasında görülenlerle yazılır:
    {"commons": "File:Ad.jpg", "width": 2129, "height": 2657, "credit": "...", "license": "CC BY 3.0", "alt": "..."}
Dikey görselde önemli yer ortada değilse "focus": "50% 20%" eklenir. Harita ve belge gibi kenarı kesilmemesi gerekenlere "tam": true eklenir. Adresleri bu betik dosya adından hesaplar.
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
        **({"tam": True} if im.get("tam") else {}),
    }


KONULAR = ("Mitoloji", "Destanlar", "Efsaneler", "Din ve kutsal metinler", "Tarih", "Atatürk ve Cumhuriyet", "Siyaset tarihi", "Edebiyat", "Masallar",
           "Sanat", "Müzik", "Felsefe", "Bilim", "Doğa ve canlılar", "İnsan vücudu", "Beyin ve davranış", "İcatlar ve teknoloji",
           "Film ve dizi dünyası", "Hayali dünyalar", "Animasyon", "Sevilen kitaplar", "Oyunlar", "Popüler müzik", "Popüler kültür", "Dil ve kültür", "Yemek", "Para ve insan", "Coğrafya ve yerler")

degistir = "--degistir" in sys.argv
yol = Path(next(a for a in sys.argv[1:] if not a.startswith("--")))
s = json.loads(yol.read_text("utf8"))
sid = s["id"]
dizi_mi = "bolumler" in s
if not re.fullmatch(r"[a-z0-9-]{3,60}", sid):
    hata.append("id küçük harf, rakam ve kısa çizgiden oluşmalı")
if sid in {x["id"] for x in json.loads((KOK / "public" / "kartlar" / "kartlar.json").read_text("utf8"))}:
    hata.append("bu id var, başka id seç")
if s["topic"] not in KONULAR:
    hata.append("topic şunlardan biri olmalı: " + ", ".join(KONULAR))
if len(s.get("sources", [])) < 2:
    hata.append("en az 2 kaynak gerekli")
if s.get("agirlik") not in (1, 2, 3):
    hata.append("agirlik 1, 2 ya da 3 olmalı")
etiket = s.get("etiket", [])
if not 2 <= len(etiket) <= 5 or any(e != e.strip().replace("I", "ı").replace("İ", "i").lower() or not 2 <= len(e) <= 30 for e in etiket):
    hata.append("etiket: 2-5 tane, küçük harfle")
ozet, en_cok = s.get("ozet", "").strip(), 220 if dizi_mi else 140
if not 20 <= len(ozet) <= en_cok or any(c in ozet for c in "—–!"):
    hata.append(f"ozet {len(ozet)} karakter, 20-{en_cok} olmalı, uzun tire ve ünlem olmadan")
if not 3 <= len(s["title"]) <= 60:
    hata.append(f"title {len(s['title'])} karakter, en çok 60 olmalı")
cikti = {"id": sid, "topic": s["topic"], "title": s["title"].strip(), "ozet": ozet, "etiket": etiket, "agirlik": s.get("agirlik")}

if dizi_mi:
    b = s["bolumler"]
    if not 3 <= len(b) <= 40:
        hata.append("dizide 3-40 bölüm olmalı")
    for n, x in enumerate(b, 1):
        if x["id"] != f"{sid}-{n}" or not 3 <= len(x["title"]) <= 60:
            hata.append(f"{n}. bölüm: id {sid}-{n} olmalı, başlık en çok 60 karakter")
    cikti |= {"kapak": gorsel("kapak", s["kapak"]), "bolumler": [{"id": x["id"], "title": x["title"].strip()} for x in b]}
    kisiler = s.get("kisiler", [])
    for x in kisiler:
        if not 2 <= len(x["ad"]) <= 40 or not 10 <= len(x["kim"]) <= 120 or not isinstance(x["bolum"], int) or not 1 <= x["bolum"] <= len(b):
            hata.append(f"kisiler, {x['ad']}: ad 2-40, kim 10-120 karakter, bolum dizideki bir sıra olmalı")
    if kisiler:
        cikti["kisiler"] = [{"ad": x["ad"].strip(), "kim": x["kim"].strip(), "bolum": x["bolum"]} for x in kisiler]
    bakilacak = [("kapak", cikti["kapak"])]
else:
    if ("dizi" in s) != ("sira" in s) or ("dizi" in s and sid != f"{s['dizi']}-{s['sira']}"):
        hata.append("bölümde dizi ve sira birlikte olmalı, id dizi-sira biçiminde")
    if not 4 <= len(s["cards"]) <= 7:
        hata.append(f"{len(s['cards'])} kart var, 4-7 olmalı")
    h = s.get("hatirla", [])
    if not 2 <= len(h) <= 3:
        hata.append("hatirla: 2 ya da 3 soru gerekli")
    for n, x in enumerate(h, 1):
        if not 10 <= len(x["soru"]) <= 140 or not x["soru"].strip().endswith("?"):
            hata.append(f"hatirla {n}: soru 10-140 karakter olmalı ve soru işaretiyle bitmeli")
        if not 1 <= len(x["cevap"]) <= 160:
            hata.append(f"hatirla {n}: cevap en çok 160 karakter olmalı")
    kartlar = []
    for i, k in enumerate(s["cards"], 1):
        kid = f"{sid}-{i}"
        baslik, metin = k["title"].strip(), k["body"].strip()
        hata += [f"{kid}: {x}" for x in denetle(baslik, metin)]
        kartlar.append({"id": kid, "title": baslik, "body": metin, "image": gorsel(kid, k["image"])})
    if len({k["image"]["url"] for k in kartlar}) < len(kartlar):
        hata.append("aynı görsel iki kartta kullanılmış")
    if "dizi" in s:
        olan = s.get("olan", "").strip()
        if not 30 <= len(olan) <= 220:
            hata.append(f"olan {len(olan)} karakter, 30-220 olmalı: bölümde ne olduğu, okumuş birine hatırlatır gibi")
        cikti |= {"dizi": s["dizi"], "sira": s["sira"], "olan": olan}
    cikti |= {"cards": kartlar, "hatirla": [{"soru": x["soru"].strip(), "cevap": x["cevap"].strip()} for x in h]}
    bakilacak = [(k["id"], k["image"]) for k in kartlar]
if hata:
    sys.exit("DÜZELT:\n" + "\n".join(hata))
cikti["sources"] = s["sources"]
metin = json.dumps(cikti, ensure_ascii=False, separators=(",", ":"))
if "$cicero$" in metin:
    sys.exit("DÜZELT:\nmetinde $cicero$ geçiyor")
sql = f"select ozel.ekle($cicero${metin}$cicero$, '{hashlib.md5(metin.encode()).hexdigest()}'{', true' if degistir else ''});"
yol.with_suffix(".sql").write_text(sql, "utf8")
print("Tarayıcıda açılıp bakılacak görseller:")
print("\n".join(f"{kid}: {g['url']}  ({g['alt']})" for kid, g in bakilacak))
print("SQL:", yol.with_suffix(".sql"), len(sql), "karakter")
