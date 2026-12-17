import { BubbleLine } from './meta';
import { SortRecorder } from './recorder';
import type { SortTrace } from './types';

/** Classic bubble sort. Stops after a pass with no swaps, which makes sorted input O(n). */
export function bubbleSort(input: readonly number[]): SortTrace {
  const rec = new SortRecorder(input);
  const n = rec.length;

  if (n <= 1) {
    rec.markAllSorted(
      BubbleLine.mark,
      n === 0 ? 'An empty array is already sorted.' : 'A single element is already sorted.',
    );
    return rec.finish();
  }

  for (let i = 0; i < n; i += 1) {
    rec.note(
      BubbleLine.outer,
      `Pass ${i + 1}: bubble the largest unsorted value to index ${n - 1 - i}.`,
    );
    let swapped = false;
    rec.note(BubbleLine.reset, 'swapped ← false');

    for (let j = 0; j < n - i - 1; j += 1) {
      const left = rec.value(j);
      const right = rec.value(j + 1);
      const diff = rec.compare(
        j,
        j + 1,
        BubbleLine.compare,
        `Compare a[${j}] = ${left} with a[${j + 1}] = ${right}.`,
      );
      if (diff > 0) {
        rec.swap(j, j + 1, BubbleLine.swap, `Swap ${left} and ${right}.`);
        swapped = true;
        rec.note(BubbleLine.flag, 'swapped ← true');
      }
    }

    rec.markSorted(n - 1 - i, BubbleLine.mark, `Index ${n - 1 - i} is now in its final position.`);

    if (!swapped) {
      rec.markAllSorted(
        BubbleLine.stop,
        'No swaps on this pass, so everything still unsorted is already in order.',
      );
      break;
    }
  }

  return rec.finish();
}
