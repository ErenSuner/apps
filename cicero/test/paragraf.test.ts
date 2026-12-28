import { expect, it } from 'vitest';
import kartlar from '../public/kartlar/kartlar.json';
import { paragraflar } from '../src/paragraf';

it('kısa metni ve hazır paragrafları ellemez', () => {
  expect(paragraflar('Kısa. Metin.')).toEqual(['Kısa. Metin.']);
  expect(paragraflar('a\n\nb')).toEqual(['a', 'b']);
});
it('sıra sayısından ve padişah adından bölmez', () => {
  const m = `${'Uzun bir başlangıç cümlesi '.repeat(8)}burada biter. Sonra ${'sözcük '.repeat(3)}II. Bayezid geldi ve 19. Yüzyıl ${'devam etti '.repeat(20)}bitti.`;
  expect(paragraflar(m)[1]).toMatch(/^Sonra/);
});
it('bütün kartlarda metin eksiksiz kalır', () => {
  let bolunen = 0;
  for (const s of kartlar) for (const k of s.cards) {
    const p = paragraflar(k.body);
    expect(p.join(' ').replace(/\s+/g, ' ')).toBe(k.body.replace(/\s+/g, ' '));
    if (p.length > 1) bolunen++;
  }
  console.log('bölünen', bolunen);
});
