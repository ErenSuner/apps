import { expect, it } from 'vitest';
import { ozetle, ozettenDurum } from '../src/depo/paylasan';
import type { Durum } from '../src/tipler';

it('okuma özeti geri açılınca aynı kartları ve tepkileri verir', () => {
  const d: Durum = {
    'kus-dili': { okunan: ['kus-dili-1', 'kus-dili-2'], tepki: { 'kus-dili-2': 'sikti' }, basladi: '2027-01-01T10:00:00.000Z' },
    vanilya: { okunan: ['vanilya-1'], tepki: {}, basladi: '2027-01-01T10:00:00.000Z', bitti: '2027-01-02T10:00:00.000Z', soru: { secim: 1, dogru: true, zaman: 'x' } },
    bos: { okunan: [], tepki: {} },
  };
  const o = ozetle(d);
  expect(o).toEqual({ 'kus-dili': { o: '1,2', t: { 2: 'x' } }, vanilya: { o: '1', b: '2027-01-02T10:00Z', q: 1 } });
  const g = ozettenDurum(o);
  expect(g['kus-dili'].okunan).toEqual(d['kus-dili'].okunan);
  expect(g['kus-dili'].tepki).toEqual(d['kus-dili'].tepki);
  expect(g.vanilya.bitti).toBe('2027-01-02T10:00:00.000Z');
});
