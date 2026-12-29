import { describe, expect, it } from 'vitest';
import { akisaEkle, akisKur, birlestir, bosKayit, diziOgeleri, gectiYaz, kalinan, okunduYaz, sirala } from '../src/akis';
import { eskidi, goruldu, oneriSec } from '../src/oneri';
import { bugunku, cevapYaz } from '../src/tekrar';
import type { Dizi, Durum, Kayit, Seri } from '../src/tipler';
import { gunEkle, gunu } from '../src/zevk';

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
    const ogeler = akisKur([seri('a', 'Tarih'), seri('b', 'Uzay')], durum);
    expect(ogeler[0]).toEqual({ tip: 'bugun' });
    expect(ogeler[1]).toMatchObject({ tip: 'kart', sira: 1, seri: { id: 'b' } });
  });
  it('sıkan konuyu geriye atar ama kapatmaz', () => {
    const s = [seri('x', 'Yemek'), seri('a', 'Yemek'), seri('b', 'Uzay'), seri('c', 'Tarih'), seri('d', 'Doğa'), seri('e', 'Para')];
    const l = sirala(s, { x: { ...bitik('x', 9), tepki: { 'x-1': 'sikti', 'x-2': 'sikti' } } });
    expect(l.at(-1)!.id).toBe('a');
  });
  it('yeni seriyi sona ekler, okunan yeri değiştirmez', () => {
    const a = [seri('a', 'Tarih')];
    const once = akisKur(a, {});
    const sonra = akisaEkle(once, [...a, seri('b', 'Uzay')], {});
    expect(sonra.slice(0, 3)).toEqual(once.slice(0, 3));
    expect(sonra.map((o) => o.tip)).toEqual(['bugun', 'kart', 'kart', 'gecis', 'kart', 'kart', 'gecis', 'son']);
    expect(akisaEkle(sonra, [...a, seri('b', 'Uzay')], {})).toBe(sonra);
  });
  it('açık akışa gelen yeni hikâye, bakılan ve sonraki hikâyeyi kaydırmaz', () => {
    const eski = ['Tarih', 'Uzay', 'Yemek', 'Doğa', 'Para'].map((t, i) => seri(`e${i}`, t));
    const yeni = [{ ...seri('y1', 'Dil'), eklendi: '2027-01-09' }, { ...seri('y2', 'Sanat'), eklendi: '2027-01-10' }];
    const acik = akisKur(eski, {});
    const sonra = akisaEkle(acik, [...eski, ...yeni], {}, 5);
    expect(sonra.slice(0, 10)).toEqual(acik.slice(0, 10));
    expect(sonra.filter((o) => o.tip === 'gecis')).toHaveLength(7);
  });
  it('ağırlığı ve sevdiğine yakınlığı yüksek olan öne gelir, beğenilmeyen ve bölümler akışa girmez', () => {
    const s = [{ ...seri('uzay', 'Uzay'), agirlik: 1 }, { ...seri('troya', 'Destanlar'), agirlik: 3 }, { ...seri('m1', 'Mitoloji'), etiket: ['yunan'] }, { ...seri('m2', 'Sanat'), etiket: ['yunan'] }, seri('n', 'Yemek'), { ...seri('ilyada-1', 'Destanlar'), dizi: 'ilyada', sira: 1 }];
    expect(sirala(s, {}).at(0)!.id).toBe('troya');
    expect(sirala(s, {}).at(-1)!.id).toBe('uzay');
    const l = sirala(s, { m1: { ...bitik('m1', 1), begeni: 1 }, troya: { ...bosKayit(), begeni: -1 } }).map((x) => x.id);
    expect(l[0]).toBe('m2');
    expect(l).not.toContain('troya');
    expect(l).not.toContain('ilyada-1');
  });
  it('önerilen hikâye akışın başında ikinci kez çıkmaz', () => {
    const s = Array.from({ length: 9 }, (_, i) => seri(`s${i}`, `K${i}`));
    const ilk = sirala(s, {})[0].id;
    const idler = [...new Set(akisKur(s, {}, [], new Set([ilk])).flatMap((x) => (x.tip === 'kart' ? [x.seri.id] : [])))];
    expect(idler.indexOf(ilk)).toBe(5);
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

const dizi: Dizi = { id: 'ilyada', topic: 'Destanlar', title: 'İlyada', ozet: '', kapak: { file: '', alt: '' }, bolumler: [1, 2, 3].map((n) => ({ id: `ilyada-${n}`, title: `${n}` })), sources: [] };
const bolum = (n: number): Seri => ({ ...seri(`ilyada-${n}`, 'Destanlar'), dizi: 'ilyada', sira: n });

describe('dizi', () => {
  it('bölümler sırayla, yazılmamış bölümde durur', () => {
    expect(diziOgeleri(dizi, [bolum(3), bolum(2), bolum(1)], 'ilyada-2').map((o) => o.tip)).toEqual(['kart', 'kart', 'gecis', 'kart', 'kart', 'bitti']);
    expect(diziOgeleri(dizi, [bolum(1), bolum(3)], 'ilyada-1').map((o) => o.tip)).toEqual(['kart', 'kart', 'bitti']);
  });
});

describe('öneriler', () => {
  const s = Array.from({ length: 12 }, (_, i) => seri(`s${i}`, `Konu ${i % 6}`));
  const an = (g: number) => new Date(simdi + g * 86_400_000).toISOString();
  const gor = (d: Durum, idler: string[], g: number): Durum => ({ ...d, ...Object.fromEntries(idler.map((id) => [id, goruldu(d[id] ?? bosKayit(), an(g))])) });
  it('farklı konulardan ve bir diziyle gelir, görülmeyen giriş değiştirmez', () => {
    const { oneriler } = oneriSec([...s, bolum(1)], [dizi], {}, simdi, 'g');
    expect(oneriler).toHaveLength(5);
    expect(oneriler[0].tip).toBe('dizi');
    expect(new Set(oneriler.map((o) => o.is.topic)).size).toBe(5);
  });
  it('yeni yazılan dizi bir sonraki girişte başa geçer, uygulama açıkken ekrandakiler değişmez', () => {
    const d = (id: string, konu: string, eklendi: string): Dizi => ({ ...dizi, id, topic: konu, eklendi, agirlik: 3, bolumler: [{ id: `${id}-1`, title: 'b' }] });
    const b = (id: string): Seri => ({ ...seri(`${id}-1`, 'k'), dizi: id, sira: 1 });
    const eski = d('eski', 'Tarih', an(-3)), yeni = d('yeni', 'Oyunlar', an(-1));
    const ilk = oneriSec([...s, b('eski')], [eski], {}, simdi, 'g').oneriler.map((o) => o.is.id);
    const durum = gor({}, ilk, 0);
    const sor = (gosterilen: string[]) => oneriSec([...s, b('eski'), b('yeni')], [eski, yeni], durum, simdi, 'g', gosterilen).oneriler.map((o) => o.is.id);
    expect(sor([]).slice(0, 2)).toEqual(['yeni', 'eski']);
    expect(sor([]).slice(2).every((x) => ilk.includes(x))).toBe(true);
    expect(sor(ilk)).toEqual(ilk);
    yeni.agirlik = 2;
    expect(sor([])[0]).toBe('eski');
    yeni.agirlik = 1;
    expect(sor([])).not.toContain('yeni');
  });
  it('birkaç girişte açılmayan elenir, yerine yenisi gelir, kalanlar yerinde durur', () => {
    const ilk = oneriSec(s, [], {}, simdi, 'g').oneriler.map((o) => o.is.id);
    let d = gor({}, ilk.slice(0, 2), 0);
    expect(oneriSec(s, [], d, Date.parse(an(1)), 'h').oneriler.map((o) => o.is.id)).toEqual(expect.arrayContaining(ilk.slice(0, 2)));
    d = gor(d, ilk.slice(0, 1), 2);
    expect(eskidi(d[ilk[0]].oneri, Date.parse(an(2)))).toBe(true);
    const sonra = oneriSec(s, [], d, Date.parse(an(2)), 'h');
    expect(sonra.elenen).toEqual([ilk[0]]);
    expect(sonra.oneriler.map((o) => o.is.id)).not.toContain(ilk[0]);
    expect(sonra.oneriler.map((o) => o.is.id)).toContain(ilk[1]);
  });
  it('hepsi elendiyse en eskiden elenen geri döner', () => {
    const d: Durum = Object.fromEntries(s.map((x, i) => [x.id, { ...bosKayit(), oneri: { n: 4, ilk: an(-20), elendi: an(-i - 1) } }]));
    expect(oneriSec(s, [], d, simdi, 'g').oneriler[0].is.id).toBe('s11');
  });
});

describe('kısa tekrar', () => {
  const s = [seri('a', 'x'), { ...seri('b', 'y'), hatirla: [{ soru: '1', cevap: 'c' }, { soru: '2', cevap: 'c' }] }];
  it('aynı gün sormaz, ertesi gün sorar; hatırlandıkça aralık açılır, unutulunca başa döner', () => {
    expect(bugunku(s, { a: bitik('a', 0) }, simdi)).toHaveLength(0);
    let k: Kayit = bitik('a', 1);
    expect(bugunku(s, { a: k }, simdi)).toHaveLength(1);
    let an = simdi;
    for (const bekle of [3, 7, 16]) {
      k = cevapYaz(k, 0, true, an);
      expect(bugunku(s, { a: k }, an)).toHaveLength(0);
      expect(k.tekrar![0][1]).toBe(gunEkle(gunu(an), bekle));
      expect(bugunku(s, { a: k }, an + (bekle - 1) * 86_400_000)).toHaveLength(0);
      an += bekle * 86_400_000;
      expect(bugunku(s, { a: k }, an)).toHaveLength(1);
    }
    k = cevapYaz(k, 0, false, an);
    expect(cevapYaz(k, 0, true, an)).toBe(k);
    expect(k.tekrar![0][1]).toBe(gunEkle(gunu(an), 1));
  });
  it('uzun aradan sonra da günde beşi geçmez', () => {
    const cok = Array.from({ length: 30 }, (_, i) => seri(`c${i}`, 'x'));
    const d: Durum = Object.fromEntries(cok.map((x, i) => [x.id, i < 20 ? cevapYaz(bitik(x.id, 90), 0, true, simdi - 80 * 86_400_000) : bitik(x.id, 5)]));
    const l = bugunku(cok, d, simdi);
    expect(l).toHaveLength(5);
    let sonra = d;
    for (const h of l) sonra = { ...sonra, [h.seri.id]: cevapYaz(sonra[h.seri.id], h.no, true, simdi) };
    expect(bugunku(cok, sonra, simdi)).toHaveLength(0);
  });
});
