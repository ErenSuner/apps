import { describe, expect, it } from 'vitest';
import { iz, ozettenDurum, parcala } from '../src/depo/uygulama';
import type { Kayit } from '../src/tipler';

const k = (n: number): Kayit => ({ okunan: Array.from({ length: n }, (_, i) => `x-${i}`), tepki: {} });

describe('gönderim', () => {
  it('yalnız değişenleri yollar, boş kaydı atlar', () => {
    const d = { a: k(1), b: k(2), bos: k(0) };
    expect(parcala(d, {})).toEqual([{ a: d.a, b: d.b }]);
    expect(parcala(d, { a: iz(JSON.stringify(d.a)) })).toEqual([{ b: d.b }]);
    expect(parcala(d, { a: iz(JSON.stringify(d.a)), b: iz(JSON.stringify(d.b)) })).toEqual([]);
  });
  it('büyük yükü böler, tek başına sığmayanı atlar', () => {
    const d = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`s${i}`, k(100)]));
    const p = parcala(d, {}, 3000);
    expect(p.length).toBeGreaterThan(2);
    expect(Object.keys(Object.assign({}, ...p)).length).toBe(10);
    expect(parcala({ dev: k(800) }, {})).toEqual([]);
  });
  it('taşıma linkindeki okumalar açılır', () => {
    const d = ozettenDurum({ 'kus-dili': { o: '1,2', t: { 2: 'x' } }, bozuk: { o: '' } });
    expect(d['kus-dili'].okunan).toEqual(['kus-dili-1', 'kus-dili-2']);
    expect(d['kus-dili'].tepki).toEqual({ 'kus-dili-2': 'sikti' });
    expect(d.bozuk).toBeUndefined();
  });
});
