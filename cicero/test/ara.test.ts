import { describe, expect, it } from 'vitest';
import { ara, dizinle } from '../src/ara';
import type { Seri } from '../src/tipler';

const seri = (id: string, topic: string, title: string, body: string): Seri => ({
  id, topic, title, sources: [], question: { text: '', options: [], answer: 0, explain: '' },
  cards: [{ id: `${id}-1`, title: 'Giriş', body: 'Boş', image: { file: '', alt: '' } }, { id: `${id}-2`, title: 'İkinci', body, image: { file: '', alt: '' } }],
});
const d = dizinle([
  seri('a', 'Tarih', "Göring'i kandıran ressam", 'Vermeer tablosu sahteydi'),
  seri('b', 'İnsan vücudu', 'Bulunup unutulan çare', 'Iskorbüt denizcileri öldürdü'),
  seri('c', 'Uzay', 'Ressamın yıldızı', 'x'),
]);

describe('arama', () => {
  it('Türkçe harfleri ayırmadan bulur', () => {
    expect(ara(d, 'goring').map((s) => s.seri.id)).toEqual(['a']);
    expect(ara(d, 'ISKORBUT')).toEqual([{ seri: d[1].seri, kart: 1 }]);
    expect(ara(d, 'insan vucudu').map((s) => s.seri.id)).toEqual(['b']);
  });
  it('kelime başından eşler, hepsini ister, özel karakterde bozulmaz', () => {
    expect(ara(d, 'ressam').map((s) => s.seri.id)).toEqual(['a', 'c']);
    expect(ara(d, 'eer')).toEqual([]);
    expect(ara(d, 'ressam uzay').map((s) => s.seri.id)).toEqual(['c']);
    expect(ara(d, '(')).toEqual([]);
    expect(ara(d, '  ')).toEqual([]);
  });
});
