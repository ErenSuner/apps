import { expect, test } from 'vitest';
import { rafi, raflaraDiz } from '../src/raflar';

test('her konu doğru rafa gider', () => {
  const beklenen: Record<string, string[]> = {
    'Destanlar ve efsaneler': ['Destanlar', 'Mitoloji', 'Efsaneler', 'Masallar'],
    'Din ve düşünce': ['Din ve kutsal metinler', 'Felsefe'],
    Sanat: ['Sanat', 'Müzik', 'Sanat ve dolandırıcılık'],
    'Popüler kültür': ['Popüler kültür', 'Film ve dizi dünyası', 'Hayali dünyalar', 'Çizgi roman', 'Animasyon', 'Sevilen kitaplar', 'Oyunlar', 'Popüler müzik'],
    'Edebiyat ve dil': ['Edebiyat', 'Dil ve kültür'],
    'Bilim ve canlılar': ['Bilim', 'Doğa ve canlılar', 'Doğa ve tarih', 'Hayvanlar', 'İnsan vücudu', 'Beyin ve davranış', 'İcatlar ve teknoloji', 'Mühendislik', 'Uzay'],
    Tarih: ['Tarih', 'Atatürk ve Cumhuriyet', 'Siyaset tarihi'],
    'Gündelik hayat': ['Günlük eşyalar', 'Para ve insan', 'Tuhaf yerler', 'Yemek', 'Suç ve hackerlar'],
  };
  for (const [raf, konular] of Object.entries(beklenen)) for (const k of konular) expect(rafi(k), k).toBe(raf);
});

test('popüler kültür başta, öbürleri son yazılana göre', () => {
  const l = raflaraDiz([{ topic: 'Tarih', eklendi: '2026-12-29T01' }, { topic: 'Oyunlar', eklendi: '2026-12-29T00' }, { topic: 'Bilim', eklendi: '2026-12-29T03' }, { topic: 'Tarih', eklendi: '2026-12-29T05' }, { topic: 'Yemek' }]);
  expect(l.map((r) => [r.ad, r.isler.length])).toEqual([['Popüler kültür', 1], ['Tarih', 2], ['Bilim ve canlılar', 1], ['Gündelik hayat', 1]]);
});
