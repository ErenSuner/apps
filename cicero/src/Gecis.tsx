import { Resim } from './Resim';
import { Simge, Yuz } from './simgeler';
import type { Seri } from './tipler';

type Props = { biten: Seri; okundu: boolean; sonraki?: Seri; yakin: boolean; onBasla(): void; onKesfet(): void };

/** İki hikâyenin arasındaki durak: biri biter, öteki kapağıyla haber verilir. */
export function Gecis({ biten, okundu, sonraki, yakin, onBasla, onKesfet }: Props) {
  if (!sonraki)
    return (
      <div className="bos">
        <Yuz />
        <h2>Bu son hikâyeydi</h2>
        <p>Yenileri gelince buraya kendiliğinden eklenir.</p>
        <button className="dugme" onClick={onKesfet}>
          Keşfet'e bak
        </button>
      </div>
    );
  return (
    <div className="gecis-ic">
      <p className="biten">
        <span className="onay">{okundu ? Simge.biliyordum : Simge.asagi}</span>
        <span>
          {okundu ? 'Bitti' : 'Geçtin'}
          <b>{biten.title}</b>
        </span>
      </p>
      <button className="siradaki" onClick={onBasla}>
        <span className="siradaki-resim">{yakin && <Resim gorsel={sonraki.cards[0].image} />}</span>
        <span className="siradaki-yazi">
          <small>Sıradaki hikâye, {sonraki.topic.toLocaleLowerCase('tr')}</small>
          <b>{sonraki.title}</b>
        </span>
      </button>
      <p className="kaydir">
        {Simge.asagi} Başlamak için kaydır
      </p>
    </div>
  );
}
