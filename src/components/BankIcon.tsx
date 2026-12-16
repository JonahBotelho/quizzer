/** Stable geometric cover art shared across the library, recent banks and history. */
import type { Bank } from '../core/types';

const colours = ['#c1a1ff', '#99dcd8', '#f5b580', '#c8f87b', '#f8a8c8'];

function motif(index: number, n: number) {
  switch (index) {
    case 0:
      return <ellipse cx="22" cy="22" rx="8" ry="18" transform={`rotate(${n * 25.71} 22 22)`} />;
    case 1:
      return <path d={`M5 ${30 - n * 3} L18 ${17 - n * 2} L26 ${25 - n * 2} L39 ${12 - n}`} />;
    case 2:
      return <ellipse cx="22" cy={10 + 4 * n} rx="15" ry="6" />;
    case 3:
      return <rect x={7 + n * 2} y={7 + n * 2} width={30 - 4 * n} height={30 - 4 * n}
        transform={`rotate(${n * 9} 22 22)`} />;
    default:
      return <path d={`M5 ${9 + n * 4} Q14 ${33 + n} 22 22 T39 ${9 + n * 4}`} />;
  }
}

export function BankIcon({ bank, size = 42 }: { bank: Pick<Bank, 'id'>; size?: number }) {
  const index = Array.from(bank.id).reduce((value, c) => (value * 31 + c.charCodeAt(0)) % colours.length, 0);

  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect width="44" height="44" rx="10" fill={colours[index]} />
      {Array.from({ length: 7 }, (_, n) => (
        <g key={n} stroke="#1b1633" strokeWidth="1.35">{motif(index, n)}</g>
      ))}
    </svg>
  );
}
