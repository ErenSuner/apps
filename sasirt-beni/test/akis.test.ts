import { describe, expect, it } from 'vitest';
import { akisaEkle, akisKur, baslangicSirasi, birlestir, sirala, sorulacaklar } from '../src/akis';
import type { Durum, Seri } from '../src/tipler';

const seri = (id: string, topic: string): Seri => ({
  id, topic, title: id,
  cards: [1, 2].map((n) => ({ id: `${id}-${n}`, title: 't', body: 'b', image: { file: 'x', alt: '' } })),
  question: { text: '?', options: ['a', 'b'], answer: 0, explain: '' },
  sources: [],
});
const simdi = Date.parse('2027-01-10T12:00:00Z');
const bitik = (id: string, gun: number) => {
  const z = new Date(simdi - gun * 86_400_000).toISOString();
  return { okunan: [`${id}-1`, `${id}-2`], tepki: {}, basladi: z, bitti: z };
};

describe('akış', () => {
  it('art arda aynı konu getirmez', () => {
    const l = sirala([seri('a', 'Tarih'), seri('b', 'Tarih'), seri('c', 'Uzay'), seri('d', 'Tarih'), seri('e', 'Yemek')], {});
    l.slice(0, 4).forEach((s, i) => i && expect(s.topic).not.toBe(l[i - 1].topic));
    expect(l).toHaveLength(5);
  });
  it('dün okunan konuyla başlamaz', () => {
    const l = sirala([seri('a', 'Tarih'), seri('b', 'Tarih'), seri('c', 'Uzay')], { a: bitik('a', 1) });
    expect(l[0].id).toBe('c');
  });
  it('yarım seriden, okunmamış ilk karttan devam eder', () => {
    const durum: Durum = { b: { okunan: ['b-1'], tepki: {}, basladi: '2027-01-10T10:00:00Z' } };
    const ogeler = akisKur([seri('a', 'Tarih'), seri('b', 'Uzay')], durum, simdi);
    expect(ogeler[0]).toMatchObject({ tip: 'kart', seri: { id: 'b' } });
    expect(baslangicSirasi(ogeler, durum)).toBe(1);
  });
  it('soruyu 3 gün sonra ve bir kez sorar', () => {
    const s = [seri('a', 'Tarih'), seri('b', 'Uzay')];
    expect(sorulacaklar(s, { a: bitik('a', 2) }, simdi)).toHaveLength(0);
    expect(sorulacaklar(s, { a: bitik('a', 3) }, simdi)).toHaveLength(1);
    const cevapli = { a: { ...bitik('a', 5), soru: { secim: 0, dogru: true, zaman: '' } } };
    expect(sorulacaklar(s, cevapli, simdi)).toHaveLength(0);
    expect(akisKur(s, { a: bitik('a', 3) }, simdi)[0].tip).toBe('soru');
  });
  it('sıkan konuyu geriye atar ama kapatmaz', () => {
    const s = [seri('x', 'Yemek'), seri('a', 'Yemek'), seri('b', 'Uzay'), seri('c', 'Tarih'), seri('d', 'Doğa'), seri('e', 'Para')];
    const l = sirala(s, { x: { ...bitik('x', 9), tepki: { 'x-1': 'sikti', 'x-2': 'sikti' } } });
    expect(l.at(-1)!.id).toBe('a');
  });
  it('yeni seriyi sona ekler, okunan yeri değiştirmez', () => {
    const a = [seri('a', 'Tarih')];
    const once = akisKur(a, {}, simdi);
    const sonra = akisaEkle(once, [...a, seri('b', 'Uzay')], {});
    expect(sonra.slice(0, 2)).toEqual(once.slice(0, 2));
    expect(sonra).toHaveLength(5);
    expect(akisaEkle(sonra, [...a, seri('b', 'Uzay')], {})).toBe(sonra);
  });
  it('iki cihazın kaydını kayıpsız birleştirir', () => {
    const k = birlestir({ okunan: ['1'], tepki: { '1': 'sikti' }, bitti: 'b' }, { okunan: ['2'], tepki: { '2': 'sasirtti' } });
    expect(k.okunan).toEqual(['1', '2']);
    expect(k.tepki).toEqual({ '1': 'sikti', '2': 'sasirtti' });
    expect(k.bitti).toBe('b');
  });
});
