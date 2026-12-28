"""Yazım rehberindeki sayılabilir sınırlar. Boş liste dönerse kart uygundur."""


def denetle(baslik: str, metin: str) -> list[str]:
    paragraf, kelime = metin.count("\n\n") + 1, len(metin.split())
    return [ne for kotu, ne in (
        (len(baslik) > 67, f"başlık {len(baslik)} karakter"),
        (len(metin) > 750, f"metin {len(metin)} karakter"),
        (not 70 <= kelime <= 110, f"{kelime} kelime"),
        (paragraf not in (2, 3), f"{paragraf} paragraf"),
        (any(c in baslik + metin for c in "—–!"), "uzun tire ya da ünlem var"),
    ) if kotu]
