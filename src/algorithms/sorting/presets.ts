import { mulberry32 } from '../../lib/rng';
import type { Distribution } from './types';

const FEW_UNIQUE = [18, 36, 54, 72, 90];

function valueInRange(rng: () => number): number {
  return 8 + Math.floor(rng() * 92);
}

/** Build a teaching array. `seed` makes Randomize reproducible. */
export function generateArray(
  size: number,
  distribution: Distribution,
  rng: () => number = Math.random,
): number[] {
  const n = Math.max(0, Math.floor(size));
  if (n === 0) return [];

  if (distribution === 'random') {
    return Array.from({ length: n }, () => valueInRange(rng));
  }

  if (distribution === 'few') {
    return Array.from({ length: n }, () => FEW_UNIQUE[Math.floor(rng() * FEW_UNIQUE.length)]);
  }

  const sorted = Array.from({ length: n }, () => valueInRange(rng)).sort((a, b) => a - b);
  if (distribution === 'reversed') return sorted.reverse();

  const swaps = Math.max(1, Math.floor(n * 0.08));
  for (let swap = 0; swap < swaps; swap += 1) {
    const index = Math.floor(rng() * Math.max(1, n - 1));
    const next = Math.min(n - 1, index + 1);
    const left = sorted[index];
    sorted[index] = sorted[next];
    sorted[next] = left;
  }
  return sorted;
}

export function arrayFromSeed(size: number, distribution: Distribution, seed: number): number[] {
  return generateArray(size, distribution, mulberry32(seed));
}
