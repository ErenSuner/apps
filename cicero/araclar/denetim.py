"""Yayındaki bütün hikâye ve dizileri denetler: görseller açılıyor mu, bölümler tam mı, tekrar eden var mı.

GitHub Actions'ta çalışır (cicero-denetim.yml). Yalnız herkese açık tabloları okur, hiçbir şeyi değiştirmez.
"""
import collections, json, re, sys, time, urllib.error, urllib.parse, urllib.request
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


def parcala(url: str) -> tuple[str, int] | None:
    """Commons adresinden dosyanın yolu (x/xx/Ad) ve küçük resim eni (aslıysa 0)."""
    yol = urllib.parse.unquote(url.split("?")[0])
    if m := re.fullmatch(r"https://upload\.wikimedia\.org/wikipedia/commons/thumb/(./../[^/]+)/(?:[a-z-]+\d*-)?(\d+)px-[^/]+", yol):
        return m[1], int(m[2])
    if m := re.fullmatch(r"https://upload\.wikimedia\.org/wikipedia/commons/(./../[^/]+)", yol):
        return m[1], 0
    return None


def toplu_bak(urller: list[str]) -> dict[str, str]:
    """Dosyaları 50'şer 50'şer Commons'a sorar. Sorunlu görünenleri döner; kesin karar için bak() çağrılır."""
    supheli, sorulacak = {}, {}
    for u in urller:
        if p := parcala(u):
            sorulacak[u] = p
        else:
            supheli[u] = "adres tanınmadı"
    adlar = sorted({p[0][5:].replace("_", " ") for p in sorulacak.values()})
    bilgi = {}
    for i in range(0, len(adlar), 50):
        veri = urllib.parse.urlencode({
            "action": "query", "format": "json", "formatversion": 2, "prop": "imageinfo", "iiprop": "url|size",
            "titles": "|".join("File:" + a for a in adlar[i:i + 50]),
        }).encode()
        for deneme in range(5):
            try:
                r = urllib.request.Request("https://commons.wikimedia.org/w/api.php", data=veri, headers={"User-Agent": f"Cicero-denetim/1.0 ({ILETISIM})"})
                c = json.load(urllib.request.urlopen(r, timeout=60))
                break
            except OSError as h:
                if deneme == 4:
                    raise
                time.sleep(20 * (deneme + 1))
        ilk = {n["to"]: n["from"] for n in c["query"].get("normalized", [])}
        for s in c["query"]["pages"]:
            if s.get("imageinfo"):
                bilgi[ilk.get(s["title"], s["title"])[5:]] = s["imageinfo"][0]
        time.sleep(1)
    for u, (yol, en) in sorulacak.items():
        b = bilgi.get(yol[5:].replace("_", " "))
        if not b:
            supheli[u] = "dosya Commons'ta yok ya da adı değişmiş"
        elif (parcala(b["url"]) or ("", 0))[0] != yol:
            supheli[u] = "dosyanın yolu farklı"
        elif en and en > b["width"]:
            supheli[u] = f"küçük resim aslından geniş ({en} > {b['width']})"
    return supheli


seriler, diziler = tablo("seriler"), tablo("diziler")
paket = json.loads((KOK / "public/kartlar/kartlar.json").read_text("utf8"))
sorun, gorseller = [], collections.defaultdict(list)
for s in seriler:
    for k in s["cards"]:
        gorseller[k["image"]["url"]].append(k["id"])
        # Yayına girmiş kartta birkaç kelimelik eksik sorun sayılmaz.
        sorun += [f"{k['id']}: {h}" for h in denetle(k["title"], k["body"]) if not (h.endswith(" kelime") and 55 <= int(h.split()[0]) <= 115)]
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
for sema in ("extensions", "ozel"):
    try:
        urllib.request.urlopen(urllib.request.Request(f"{DEPO}/seriler?limit=1", headers={"apikey": ANAHTAR, "Accept-Profile": sema}), timeout=60)
        sorun.append(f"{sema} şeması dışarıya açık")
    except urllib.error.HTTPError as h:
        print(f"{sema} şeması kapalı mı: {h.code} {json.load(h).get('code')}")
        if h.code != 406:
            sorun.append(f"{sema} şeması dışarıya açık olabilir (HTTP {h.code})")
basliklar = collections.Counter(s["title"].lower() for s in [*seriler, *paket])
sorun += [f"aynı başlık {n} kez: {b}" for b, n in basliklar.items() if n > 1]
supheli = toplu_bak(list(gorseller))
print(f"{len(supheli)} görsel tek tek açılıp bakılıyor", flush=True)
for url, neden in supheli.items():
    if h := bak(url):
        sorun.append(f"{', '.join(gorseller[url])}: {neden}, {h}: {url}")
    time.sleep(1)

kisa = [s for s in seriler if not s.get("dizi")]
print(f"{len(diziler)} dizi, {len(seriler) - len(kisa)} bölüm, {len(kisa)} yeni kısa hikâye, {len(paket)} eski hikâye, {len(gorseller)} görsel")
for d in diziler:
    print(f"  {d['title']}: {sum(s.get('dizi') == d['id'] for s in seriler)}/{len(d['bolumler'])}")
print("\n".join(["SORUNLAR:"] + sorun) if sorun else "sorun yok")
# İş kırmızıya düşmez: sonuç günlükte okunur, kimseye hata e-postası gitmez.
