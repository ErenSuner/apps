"""kartlar.json içindeki, henüz inmemiş görselleri Wikimedia'dan indirip telefona göre küçültür.

GitHub Actions çalıştırır (cicero-gorsel.yml). Yalnızca upload.wikimedia.org adreslerini kabul eder.
"""
import io, json, re, sys, time, urllib.error, urllib.request
from pathlib import Path
from PIL import Image, ImageOps

PUBLIC = Path(__file__).resolve().parent.parent / "public"
IZINLI = "https://upload.wikimedia.org/"
Image.MAX_IMAGE_PIXELS = 400_000_000


# Wikimedia otomatik istemcilerden iletişim adresi ister: https://w.wiki/4wJS
ILETISIM = json.loads((PUBLIC.parent / "uygulama.json").read_text("utf8")).get("gorselIletisim")
if not ILETISIM:
    sys.exit("uygulama.json içinde gorselIletisim boş; indirme yapılmadı")
UA = f"cicero-card-images/1.0 ({ILETISIM}) python-urllib"


def adresler(url: str, genislik: int) -> list[str]:
    """Önce Wikimedia'nın hazır küçültülmüş kopyası, sonra asıl dosya. SVG yalnızca PNG kopyasıyla gelir."""
    m = re.fullmatch(r"(https://upload\.wikimedia\.org/wikipedia/[\w-]+)/(\w/\w\w)/([^/]+)", url)
    if not m:
        return [url]
    svg = m[3].lower().endswith(".svg")
    boy = next((b for b in (1280, 960) if svg or genislik > b), None)
    kopya = [f"{m[1]}/thumb/{m[2]}/{m[3]}/{boy}px-{m[3]}{'.png' if svg else ''}"] if boy else []
    return kopya + ([] if svg else [url])


def indir(url: str, genislik: int) -> bytes:
    son = None
    for tur in range(2):
        for a in adresler(url, genislik):
            try:
                with urllib.request.urlopen(urllib.request.Request(a, headers={"User-Agent": UA}), timeout=30) as y:
                    if not y.url.startswith(IZINLI):
                        raise ValueError("başka siteye yönlendirdi")
                    return y.read(80_000_000)
            except urllib.error.HTTPError as h:
                son = h
                bekle = h.headers.get("Retry-After", "")
                print("  ", h.code, h.reason, "retry-after:", bekle, a[-60:])
                if h.code == 429:
                    time.sleep(min(int(bekle) if bekle.isdigit() else 8, 30))
    raise son or RuntimeError("erişilemedi")


hata = 0
for seri in json.loads((PUBLIC / "kartlar" / "kartlar.json").read_text("utf8")):
    for kart in seri["cards"]:
        im = kart["image"]
        ad = re.fullmatch(r"kartlar/gorsel/([0-9a-f]{14}\.webp)", im["file"])
        if not ad or not im.get("url", "").startswith(IZINLI):
            continue
        hedef = PUBLIC / "kartlar" / "gorsel" / ad[1]
        if hedef.exists():
            continue
        try:
            r = ImageOps.exif_transpose(Image.open(io.BytesIO(indir(im["url"], im.get("width") or 0))))
            if "A" in r.getbands() or "transparency" in r.info:
                r = r.convert("RGBA")
                r = Image.alpha_composite(Image.new("RGBA", r.size, "white"), r)
            r = r.convert("RGB")
            r.thumbnail((1100, 1300))
            hedef.parent.mkdir(parents=True, exist_ok=True)
            r.save(hedef, quality=76, method=6)
            print("indi", kart["id"], r.size, hedef.stat().st_size // 1024, "KB")
        except Exception as h:  # tek görsel yüzünden diğerleri durmasın
            hata += 1
            print("INMEDI", kart["id"], repr(h))
        time.sleep(2)
print("inmeyen:", hata)
sys.exit(0)
