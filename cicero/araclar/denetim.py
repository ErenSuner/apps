"""Yayındaki bütün hikâye ve dizileri denetler: görseller açılıyor mu, bölümler tam mı, tekrar eden var mı.

GitHub Actions'ta çalışır (cicero-denetim.yml). Yalnız herkese açık tabloları okur, hiçbir şeyi değiştirmez.
"""
import collections, json, re, struct, sys, time, urllib.error, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kurallar import denetle

KOK = Path(__file__).resolve().parent.parent
kaynak = (KOK / "src/depo/uygulama.ts").read_text("utf8")
DEPO = re.search(r"DEPO = '([^']+)'", kaynak)[1]
ANAHTAR = re.search(r"ANAHTAR = '(sb_publishable_[^']+)'", kaynak)[1]
ILETISIM = json.loads((KOK / "uygulama.json").read_text("utf8"))["gorselIletisim"]


def tablo(ad: str) -> list[dict]:
    hepsi, sayfa = [], 0
    while True:
        r = urllib.request.Request(f"{DEPO}/{ad}?select=id,veri&order=id&limit=500&offset={sayfa * 500}", headers={"apikey": ANAHTAR})
        l = json.load(urllib.request.urlopen(r, timeout=60))
        hepsi += [x["veri"] for x in l]
        if len(l) < 500:
            return hepsi
        sayfa += 1


def bak(url: str) -> str | None:
    """Görselin başını indirir. Sorun yoksa None."""
    for deneme in range(4):
        try:
            r = urllib.request.Request(url, headers={"User-Agent": f"Cicero-denetim/1.0 ({ILETISIM})", "Range": "bytes=0-2047"})
            with urllib.request.urlopen(r, timeout=40) as y:
                bas = y.read(2048)
                tur = y.headers.get("content-type", "")
            return None if tur.startswith("image/") and len(bas) > 100 else f"görsel değil ({tur})"
        except urllib.error.HTTPError as h:
            if h.code == 429:
                time.sleep(int(h.headers.get("retry-after") or 20 * (deneme + 1)))
                continue
            return f"HTTP {h.code}"
        except OSError as h:
            time.sleep(5)
            son = str(h)
    return "cevap yok"


seriler, diziler = tablo("seriler"), tablo("diziler")
paket = json.loads((KOK / "public/kartlar/kartlar.json").read_text("utf8"))
sorun, gorseller = [], collections.defaultdict(list)
for s in seriler:
    for k in s["cards"]:
        gorseller[k["image"]["url"]].append(k["id"])
        sorun += [f"{k['id']}: {h}" for h in denetle(k["title"], k["body"])]
for d in diziler:
    gorseller[d["kapak"]["url"]].append(d["id"] + " kapak")
    var = {s["id"]: s for s in seriler if s.get("dizi") == d["id"]}
    yazilan = [b["id"] in var for b in d["bolumler"]]
    if False in yazilan and any(yazilan[yazilan.index(False):]):
        sorun.append(f"{d['id']}: arada yazılmamış bölüm var: {d['bolumler'][yazilan.index(False)]['id']}")
    sorun += [f"{b['id']}: başlık listede farklı: {b['title']} / {var[b['id']]['title']}" for b in d["bolumler"] if b["id"] in var and var[b["id"]]["title"] != b["title"]]
    sorun += [f"{i}: dizinin listesinde yok" for i in var if i not in {b["id"] for b in d["bolumler"]}]
    ayni = collections.defaultdict(list)
    for s in var.values():
        for k in s["cards"]:
            ayni[k["image"]["url"]].append(k["id"])
    sorun += [f"{d['id']}: aynı görsel {len(l)} kartta: {', '.join(l)}" for l in ayni.values() if len(l) > 1]
basliklar = collections.Counter(s["title"].lower() for s in [*seriler, *paket])
sorun += [f"aynı başlık {n} kez: {b}" for b, n in basliklar.items() if n > 1]
for url, kimler in gorseller.items():
    if h := bak(url):
        sorun.append(f"{', '.join(kimler)}: {h}: {url}")
    time.sleep(0.4)

kisa = [s for s in seriler if not s.get("dizi")]
print(f"{len(diziler)} dizi, {len(seriler) - len(kisa)} bölüm, {len(kisa)} yeni kısa hikâye, {len(paket)} eski hikâye, {len(gorseller)} görsel")
for d in diziler:
    print(f"  {d['title']}: {sum(s.get('dizi') == d['id'] for s in seriler)}/{len(d['bolumler'])}")
print("\n".join(["SORUNLAR:"] + sorun) if sorun else "sorun yok")
sys.exit(1 if sorun else 0)
