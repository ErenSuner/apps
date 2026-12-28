"""Uygulama simgesini çizer: papyonlu, şaşırmış bir mühür (uşak casus Cicero)."""
import math
from pathlib import Path
from PIL import Image, ImageDraw

KOK = Path(__file__).resolve().parent.parent / "public"
ZEMIN, MUHUR, IC = "#f4633f", "#fff0d2", "#250902"

PAPYON = [(45.5, 76), (30.5, 68.5), (29.5, 70), (29.5, 88), (30.5, 89.5), (45.5, 82), (54.5, 82), (69.5, 89.5), (70.5, 88), (70.5, 70), (69.5, 68.5), (54.5, 76)]

TIRTIK = [(50 + 40 * math.sin(i * math.pi / 8), 50 - 40 * math.cos(i * math.pi / 8)) for i in range(16)]

def ciz(boy, oran, ad, kose):
    b = boy * 4
    im = Image.new("RGBA", (b, b), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, b - 1, b - 1), radius=int(b * kose), fill=ZEMIN)
    r = b * oran
    k = r / 50
    X = lambda x: b / 2 + (x - 50) * k
    for x, y, c in [(50, 50, 42)] + [(x, y, 9) for x, y in TIRTIK]:
        d.ellipse([X(x - c), X(y - c), X(x + c), X(y + c)], fill=MUHUR)
    for x in (38, 62):
        d.ellipse([X(x - 6), X(32), X(x + 6), X(44)], fill=IC)
    d.ellipse([X(44), X(48.5), X(56), X(63.5)], fill=IC)
    d.polygon([(X(x), X(y)) for x, y in PAPYON], fill=IC)
    im.resize((boy, boy), Image.LANCZOS).save(KOK / ad, optimize=True)

ciz(192, .42, "simge-192.png", .22)
ciz(512, .42, "simge-512.png", .22)
ciz(512, .33, "simge-maske-512.png", 0)
daireler = "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="9"/>' for x, y in TIRTIK)
(KOK / "simge.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="{ZEMIN}"/><g transform="translate(8 8) scale(.84)"><g fill="{MUHUR}"><circle cx="50" cy="50" r="42"/>{daireler}</g><g fill="{IC}"><circle cx="38" cy="38" r="6"/><circle cx="62" cy="38" r="6"/><ellipse cx="50" cy="56" rx="6" ry="7.5"/><path d="M45.5 76 30.5 68.5 29.5 70V88L30.5 89.5 45.5 82H54.5L69.5 89.5 70.5 88V70L69.5 68.5 54.5 76Z"/></g></g></svg>\n')
