"""Kart görsellerini uygulamadaki kırpmalarıyla yan yana dizer; gözle bakıp kötü kadrajı bulmak için.

    python3 araclar/kontak.py KLASOR [SAAT]     (SAAT verilirse yalnız son o kadar saatte eklenenler)

GitHub Actions'ta çalışır (cicero-kontak.yml), Pillow ister. Yalnız herkese açık tabloları okur.
"""
import datetime, io, json, re, sys, time, urllib.error, urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

KOK = Path(__file__).resolve().parent.parent
kaynak = (KOK / "src/depo/uygulama.ts").read_text("utf8")
DEPO = re.search(r"DEPO = '([^']+)'", kaynak)[1]
ANAHTAR = re.search(r"ANAHTAR = '(sb_publishable_[^']+)'", kaynak)[1]
ILETISIM = json.loads((KOK / "uygulama.json").read_text("utf8"))["gorselIletisim"]
hedef = Path(sys.argv[1])
hedef.mkdir(parents=True, exist_ok=True)
saat = float(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2] else 1e6
sinir = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=min(saat, 1e5))).isoformat()
G, Y, SUTUN = 250, 455, 7  # telefon genişliği 390, okuma alanı 710: aynı oran
YAZI = next((str(p) for p in Path("/usr/share/fonts").rglob("DejaVuSans.ttf")), None)
yazi = ImageFont.truetype(YAZI, 12) if YAZI else ImageFont.load_default()


def tablo(ad):
    r = urllib.request.Request(f"{DEPO}/{ad}?select=id,veri,guncellendi&order=eklendi&limit=1000", headers={"apikey": ANAHTAR})
    return [x["veri"] for x in json.load(urllib.request.urlopen(r, timeout=60)) if x["guncellendi"] >= sinir]


def indir(url):
    for u in dict.fromkeys([url.replace("/960px-", "/500px-"), url]):
        for deneme in range(4):
            try:
                r = urllib.request.Request(u, headers={"User-Agent": f"Cicero-denetim/1.0 ({ILETISIM})"})
                return Image.open(io.BytesIO(urllib.request.urlopen(r, timeout=40).read())).convert("RGB")
            except urllib.error.HTTPError as h:
                if h.code != 429:
                    break
                time.sleep(int(h.headers.get("retry-after") or 15 * (deneme + 1)))
            except OSError:
                time.sleep(3)
    return None


def yuzde(s):
    ad = {"left": 0, "top": 0, "center": 50, "right": 100, "bottom": 100}
    l = [ad.get(p, None) if p in ad else float(p.rstrip("%")) for p in s.split()]
    return (l + [50])[:2]


def kare(g, h_min, h_max, yatay, dikey):
    """KartEkrani ve stil.css'teki kırpmanın aynısı."""
    im = indir(g["url"])
    if im is None:
        return Image.new("RGB", (G, 180), "#c00")
    oran = (g.get("width") or im.width) / (g.get("height") or im.height)
    h = round(min(max(G / oran, h_min), h_max))
    if g.get("license") == "Özgün çizim" or oran > 1.9 or oran < 0.5:
        zemin = Image.new("RGB", (G, h), "#ddd")
        ic = ImageOps.contain(im, (round(G * 0.9), h - 60))
        zemin.paste(ic, ((G - ic.width) // 2, 45))
        return zemin
    x, y = yuzde(g["focus"]) if g.get("focus") else (50, dikey if oran < 0.95 else yatay)
    o = max(G / im.width, h / im.height)
    im = im.resize((max(G, round(im.width * o)), max(h, round(im.height * o))))
    sol, ust = round((im.width - G) * x / 100), round((im.height - h) * y / 100)
    return im.crop((sol, ust, sol + G, ust + h))


def yaz(c, x, y, s, renk="black", satir=2):
    sozler, l = s.split(), [""]
    for w in sozler:
        if c.textlength(f"{l[-1]} {w}", font=yazi) > G - 6 and l[-1]:
            l.append(w)
        else:
            l[-1] = f"{l[-1]} {w}".strip()
    for i, t in enumerate(l[:satir]):
        c.text((x, y + i * 14), t, fill=renk, font=yazi)


diziler, seriler = tablo("diziler"), tablo("seriler")
sira = [(d["title"], [(d["kapak"], "KAPAK", d["title"])]) for d in diziler]
sira += [(s["id"], [(k["image"], k["id"], k["title"]) for k in s["cards"]]) for s in sorted(seriler, key=lambda s: (s.get("dizi") or "", s.get("sira") or 0))]
SAT = round(Y * 0.6) + 66
sayfa, no = [], 0


def kaydet():
    global sayfa, no
    if not sayfa:
        return
    t = Image.new("RGB", (SUTUN * (G + 8), len(sayfa) * SAT), "white")
    c = ImageDraw.Draw(t)
    for r, (ad, l) in enumerate(sayfa):
        for i, (g, kid, baslik) in enumerate(l[:SUTUN]):
            x, y = i * (G + 8), r * SAT
            yaz(c, x, y + 2, f"{kid} {baslik}", "#a00")
            t.paste(kare(g, Y * 0.38, Y * 0.6, 30, 8), (x, y + 32))
            yaz(c, x, y + SAT - 32, g.get("alt", ""))
            time.sleep(0.3)
    no += 1
    t.save(hedef / f"kontak-{no:02}.jpg", quality=80)
    sayfa = []


for x in sira:
    sayfa.append(x)
    if len(sayfa) == 5:
        kaydet()
kaydet()
print(f"{len(sira)} satır, {no} sayfa")
