"""Zamanlanmış kart yazma görevi için özet: kaç kart okundu, hangi konular tuttu, kaç seri yazılmalı.

    python3 -I araclar/durum.py OKUMA_DOSYASI [SERILER_DOSYASI] [OZET_DOSYASI]

Dosyalar, sayfanın okuma/ ve seriler/ koleksiyonlarının satır başına bir JSON nesnesi olan dökümleridir.
OZET_DOSYASI kurulu uygulamanın gönderdiği son özettir (src/depo/paylasan.ts), tek JSON nesnesi.
"""
import json, sys
from collections import Counter, defaultdict
from pathlib import Path

HEDEF = 150      # önünde hep bu kadar okunmamış kart dursun
EN_COK_SERI = 4  # tek çalışmada yazılacak en fazla seri


def satirlar(yol):
    for satir in Path(yol).read_text("utf8").splitlines():
        satir = satir.strip()
        if satir.startswith("{"):
            v = json.loads(satir)
            if "id" in v and isinstance(v.get("data"), dict):
                yield v["id"], v["data"]


okuma = dict(satirlar(sys.argv[1]))
if len(sys.argv) > 3:
    AD = {"s": "sasirtti", "b": "biliyordum", "x": "sikti"}
    for kimlik, o in json.loads(Path(sys.argv[3]).read_text("utf8")).items():
        k = okuma.setdefault(kimlik, {})
        k["okunan"] = sorted({*k.get("okunan", []), *(f"{kimlik}-{n}" for n in o["o"].split(","))})
        k["tepki"] = {**k.get("tepki", {}), **{f"{kimlik}-{n}": AD.get(t) for n, t in o.get("t", {}).items()}}
        if "q" in o:
            k.setdefault("soru", {"dogru": bool(o["q"])})
kok = Path(__file__).resolve().parent.parent
seriler = {s["id"]: s for s in json.loads((kok / "public" / "kartlar" / "kartlar.json").read_text("utf8"))}
veritabani = dict(satirlar(sys.argv[2])) if len(sys.argv) > 2 else {}
gorunen = set((kok / "uretim" / "sayfadaki.txt").read_text("utf8").split()) | set(veritabani)
yarim = sorted(({y.stem for y in (kok / "uretim" / "cards").glob("*.json")} | set(seriler)) - gorunen)
seriler.update(veritabani)

okunmamis, konu, sikan, sasirtan = 0, defaultdict(Counter), [], []
for kimlik, s in seriler.items():
    k = okuma.get(kimlik, {})
    okunan = set(k.get("okunan", []))
    okunmamis += sum(c["id"] not in okunan for c in s["cards"])
    konu[s["topic"]]["seri"] += 1
    konu[s["topic"]]["okunan"] += len(okunan)
    for c in s["cards"]:
        t = k.get("tepki", {}).get(c["id"])
        if t:
            konu[s["topic"]][t] += 1
            (sikan if t == "sikti" else sasirtan if t == "sasirtti" else []).append(c["title"])
    if "soru" in k:
        konu[s["topic"]]["soru doğru" if k["soru"].get("dogru") else "soru yanlış"] += 1

ortalama = max(1, sum(len(s["cards"]) for s in seriler.values()) / max(1, len(seriler)))
eksik = max(0, HEDEF - okunmamis)
print("okunmamış kart:", okunmamis)
print("yarım kalan, veritabanına konacak:", ", ".join(yarim) or "yok")
print("yazılacak seri:", min(EN_COK_SERI, round(eksik / ortalama)))
for ad, c in sorted(konu.items(), key=lambda x: x[1]["seri"]):
    print(f"- {ad}:", ", ".join(f"{a} {n}" for a, n in c.items()))
print("şaşırtanlar:", "; ".join(sasirtan[-15:]) or "yok")
print("sıkanlar:", "; ".join(sikan[-15:]) or "yok")
print("var olan seriler:", "; ".join(s["title"] for s in seriler.values()))
