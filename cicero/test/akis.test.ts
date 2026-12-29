import { describe, expect, it } from 'vitest';
import { akisaEkle, akisKur, baslangicSirasi, birlestir, bosKayit, gectiYaz, kalinan, okunduYaz, sirala, sorulacaklar } from '../src/akis';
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
    expect(akisKur(s, { a: bitik('a', 3) }, simdi).map((o) => o.tip)).toEqual(['kart', 'kart', 'soru', 'gecis', 'son']);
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
    expect(sonra.map((o) => o.tip)).toEqual(['kart', 'kart', 'gecis', 'kart', 'kart', 'gecis', 'son']);
    expect(akisaEkle(sonra, [...a, seri('b', 'Uzay')], {})).toBe(sonra);
  });
  it('yeni yazılanlar eskilerin arasına girer, açık akışta bakılan ve sonraki hikâye yerinde kalır', () => {
    const eski = ['Tarih', 'Uzay', 'Yemek', 'Doğa', 'Para'].map((t, i) => seri(`e${i}`, t));
    const yeni = [{ ...seri('y1', 'Dil'), eklendi: '2027-01-09' }, { ...seri('y2', 'Sanat'), eklendi: '2027-01-10' }];
    expect(sirala([...eski, ...yeni], {}).map((s) => s.id)).toEqual(['e0', 'y2', 'e1', 'e2', 'y1', 'e3', 'e4']);
    const idler = (o: ReturnType<typeof akisKur>) => [...new Set(o.flatMap((x) => (x.tip === 'kart' ? [x.seri.id] : [])))];
    const acik = akisKur(eski, {}, simdi);
    expect(idler(akisaEkle(acik, [...eski, ...yeni], {}, 4))).toEqual(['e0', 'e1', 'e2', 'y2', 'e3', 'y1', 'e4']);
    expect(akisaEkle(acik, [...eski, ...yeni], {}, 4).slice(0, 9)).toEqual(acik.slice(0, 9));
  });
  it('hızlı geçilen hikâye okunmuş sayılmaz, sona gider; yarısı okunan biter', () => {
    const s = seri('a', 'Tarih');
    s.cards = [1, 2, 3, 4, 5].map((n) => ({ ...s.cards[0], id: `a-${n}` }));
    let k = gectiYaz(s, bosKayit(), 'z');
    expect(k).toMatchObject({ okunan: [], gecildi: 'z' });
    expect(sirala([s, seri('b', 'Uzay')], { a: k }).map((x) => x.id)).toEqual(['b', 'a']);
    k = okunduYaz(s, okunduYaz(s, k, 0, 'z'), 2, 'z');
    expect(k.gecildi).toBeUndefined();
    expect(kalinan(s, { a: k })).toBe(3);
    expect(gectiYaz(s, k, 'z').gecildi).toBe('z');
    k = okunduYaz(s, k, 4, 'son');
    expect(k).toMatchObject({ bitti: 'son' });
    expect(k.okunan).toHaveLength(5);
  });
  it('iki cihazın kaydını kayıpsız birleştirir', () => {
    const k = birlestir({ okunan: ['1'], tepki: { '1': 'sikti' }, bitti: 'b' }, { okunan: ['2'], tepki: { '2': 'sasirtti' } });
    expect(k.okunan).toEqual(['1', '2']);
    expect(k.tepki).toEqual({ '1': 'sikti', '2': 'sasirtti' });
    expect(k.bitti).toBe('b');
  });
});
