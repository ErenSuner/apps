import { expect, test } from 'vitest';
import { rafi } from '../src/raflar';

test('her konu doğru rafa gider', () => {
  const beklenen: Record<string, string[]> = {
    'Destanlar ve efsaneler': ['Destanlar', 'Mitoloji', 'Efsaneler', 'Masallar'],
    'Din ve düşünce': ['Din ve kutsal metinler', 'Felsefe'],
    Sanat: ['Sanat', 'Müzik', 'Sanat ve dolandırıcılık'],
    'Edebiyat ve sinema': ['Edebiyat', 'Film ve dizi dünyası', 'Dil ve kültür'],
    'Bilim ve canlılar': ['Bilim', 'Doğa ve canlılar', 'Doğa ve tarih', 'Hayvanlar', 'İnsan vücudu', 'Beyin ve davranış', 'İcatlar ve teknoloji', 'Mühendislik', 'Uzay'],
    Tarih: ['Tarih', 'Atatürk ve Cumhuriyet', 'Siyaset tarihi'],
    'Gündelik hayat': ['Günlük eşyalar', 'Para ve insan', 'Tuhaf yerler', 'Yemek', 'Suç ve hackerlar'],
  };
  for (const [raf, konular] of Object.entries(beklenen)) for (const k of konular) expect(rafi(k), k).toBe(raf);
});
