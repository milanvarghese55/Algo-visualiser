import { InsertionLine } from './meta';
import { SortRecorder } from './recorder';
import type { SortTrace } from './types';

/**
 * Insertion sort. The key is held outside the array while larger prefix values
 * shift right. Equal keys stop the scan, so the sort is stable.
 */
export function insertionSort(input: readonly number[]): SortTrace {
  const rec = new SortRecorder(input);
  const n = rec.length;

  if (n <= 1) {
    rec.markAllSorted(
      InsertionLine.place,
      n === 0 ? 'An empty array is already sorted.' : 'A single element is already sorted.',
    );
    return rec.finish();
  }

  for (let i = 1; i < n; i += 1) {
    const range: readonly [number, number] = [0, i];
    const key = rec.item(i);
    rec.note(InsertionLine.outer, `Take the next key from index ${i}.`, { range });
    rec.note(InsertionLine.key, `key ← ${key.value}.`, { range, pivot: i });
    rec.note(InsertionLine.cursor, `j ← ${i - 1}.`, { range, pivot: i });

    let j = i - 1;
    while (j >= 0) {
      const current = rec.value(j);
      const diff = rec.compareToKey(
        j,
        key.value,
        j + 1,
        InsertionLine.compare,
        `Compare a[${j}] = ${current} with key ${key.value}.`,
        { range },
      );
      if (diff <= 0) break;
      rec.writeAt(j + 1, rec.item(j), InsertionLine.shift, `Shift ${current} one cell right.`, {
        range,
        pivot: j,
      });
      j -= 1;
      rec.note(
        InsertionLine.decrement,
        j >= 0 ? `j ← ${j}.` : 'j walked off the front of the array.',
        {
          range,
          pivot: Math.max(0, j),
        },
      );
    }

    rec.writeAt(j + 1, key, InsertionLine.place, `Place key ${key.value} at index ${j + 1}.`, {
      range,
    });
  }

  rec.markAllSorted(InsertionLine.place, 'The prefix covers the whole array, so it is sorted.');
  return rec.finish();
}
