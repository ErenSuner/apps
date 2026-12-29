import { expect, test } from 'vitest';
import { kisiler } from '../src/KimKim';
import type { Dizi, Seri } from '../src/tipler';

const dizi = { kisiler: [
  { ad: 'Henry', kim: 'eski kral', bolum: 1 }, { ad: 'Henry Tudor', kim: 'sürgün', bolum: 2 },
  { ad: 'Konstantin', kim: 'imparator', bolum: 1 }, { ad: 'Şimon', kim: 'kardeş', bolum: 1 }, { ad: 'Sonraki', kim: 'henüz yok', bolum: 5 },
] } as unknown as Dizi;
const bolum = (body: string) => ({ sira: 2, cards: [{ title: '', body }] }) as unknown as Seri;
const adlar = (body: string) => kisiler(dizi, bolum(body)).burada.map((k) => k.ad);

test('ad başka bir adın ya da sözcüğün içindeyse sayılmaz', () => {
  expect(adlar("Henry Tudor Konstantinopolis'e hiç gitmedi.")).toEqual(['Henry Tudor']);
  expect(adlar("Henry'nin oğlu, Şimon'u ve Konstantin'i gördü.")).toEqual(['Henry', 'Konstantin', 'Şimon']);
});
test('henüz çıkmamış kişi gösterilmez', () => expect(adlar('Sonraki geldi.')).toEqual([]));
