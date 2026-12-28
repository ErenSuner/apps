"""Uygulama simgesini çizer: şaşırmış yıldız. Harf içermez."""
import math
from pathlib import Path
from PIL import Image, ImageDraw

KOK = Path(__file__).resolve().parent.parent / "public"
ZEMIN, YILDIZ, IC = "#f4633f", "#ffd76a", "#250902"

def noktalar(m, r):
    return [(m + r * (1 if i % 2 == 0 else .76) * math.sin(i / 24 * 2 * math.pi),
             m - r * (1 if i % 2 == 0 else .76) * math.cos(i / 24 * 2 * math.pi)) for i in range(24)]

def ciz(boy, oran, ad, kose):
    b = boy * 4
    im = Image.new("RGBA", (b, b), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, b - 1, b - 1), radius=int(b * kose), fill=ZEMIN)
    r = b * oran
    d.polygon(noktalar(b / 2, r), fill=YILDIZ)
    k = r / 50
    for x in (-12, 12):
        d.ellipse([b / 2 + (x - 6.5) * k, b / 2 - 13.5 * k, b / 2 + (x + 6.5) * k, b / 2 - .5 * k], fill=IC)
    d.ellipse([b / 2 - 7.5 * k, b / 2 + 5 * k, b / 2 + 7.5 * k, b / 2 + 24 * k], fill=IC)
    im.resize((boy, boy), Image.LANCZOS).save(KOK / ad, optimize=True)

ciz(192, .42, "simge-192.png", .22)
ciz(512, .42, "simge-512.png", .22)
ciz(512, .33, "simge-maske-512.png", 0)
uc = " ".join(f"{x:.1f},{y:.1f}" for x, y in noktalar(50, 42))
(KOK / "simge.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="{ZEMIN}"/><polygon points="{uc}" fill="{YILDIZ}"/><g fill="{IC}"><circle cx="40" cy="44" r="5.5"/><circle cx="60" cy="44" r="5.5"/><ellipse cx="50" cy="62" rx="6.3" ry="8"/></g></svg>\n')
