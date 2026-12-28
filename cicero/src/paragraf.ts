/** Uzun ve bölünmemiş metni, ortasına en yakın cümle sonundan iki paragrafa ayırır. */
export function paragraflar(metin: string): string[] {
  const hazir = metin.split(/\n+/).filter(Boolean);
  if (hazir.length > 1 || metin.length < 420) return hazir;
  // "19. Yüzyıl", "II. Bayezid", "Dr. X" gibi yerler cümle sonu sayılmaz.
  const sonlar = [...metin.matchAll(/([^\s]+[.!?]["”’)]?) (?=["“]?[A-ZÇĞİÖŞÜ0-9])/g)]
    .filter((m) => !/^["“(]?(\d{1,2}|[IVXLC]+|\p{Lu}\p{L}{0,2})\.$/u.test(m[1]))
    .map((m) => m.index + m[0].length);
  const orta = metin.length * 0.5;
  const yer = sonlar.sort((a, b) => Math.abs(a - orta) - Math.abs(b - orta))[0];
  if (!yer || yer < metin.length * 0.25 || yer > metin.length * 0.75) return hazir;
  return [metin.slice(0, yer).trim(), metin.slice(yer).trim()];
}
