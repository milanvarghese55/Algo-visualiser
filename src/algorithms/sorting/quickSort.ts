import { QuickLine } from './meta';
import { SortRecorder } from './recorder';
import type { SortTrace } from './types';

function span(lo: number, hi: number): readonly [number, number] | null {
  return lo <= hi ? [lo, hi] : null;
}

/**
 * In-place quicksort with Lomuto partition and the rightmost element as pivot.
 * Sorted input is the worst case: every partition peels off a single element.
 */
export function quickSort(input: readonly number[]): SortTrace {
  const rec = new SortRecorder(input);
  const n = rec.length;

  if (n <= 1) {
    rec.markAllSorted(
      QuickLine.base,
      n === 0 ? 'An empty array is already sorted.' : 'A single element is already sorted.',
    );
    return rec.finish();
  }

  const partition = (lo: number, hi: number): number => {
    const pivot = rec.value(hi);
    const range = span(lo, hi);
    let i = lo;
    rec.note(
      QuickLine.boundary,
      `Boundary i ← ${lo}. Smaller-or-equal values collect to its left.`,
      {
        range,
        pivot: hi,
      },
    );

    for (let j = lo; j < hi; j += 1) {
      rec.note(QuickLine.scan, `Scan j = ${j}.`, { range, pivot: hi });
      const value = rec.value(j);
      const diff = rec.compare(
        j,
        hi,
        QuickLine.compare,
        `Compare a[${j}] = ${value} with pivot ${pivot}.`,
        { range, pivot: hi },
      );
      if (diff <= 0) {
        if (i !== j) {
          rec.swap(i, j, QuickLine.exchange, `Move ${value} into the ≤ pivot region.`, {
            range,
            pivot: hi,
          });
        }
        i += 1;
        rec.note(QuickLine.exchange, `Advance the boundary to i ← ${i}.`, { range, pivot: hi });
      }
    }

    if (i !== hi) {
      rec.swap(i, hi, QuickLine.settle, `Place pivot ${pivot} at its final index ${i}.`, { range });
    } else {
      rec.note(QuickLine.settle, `Pivot ${pivot} is already at its final index ${i}.`, {
        range,
        pivot: i,
      });
    }
    return i;
  };

  const sort = (lo: number, hi: number): void => {
    if (lo > hi) return;
    if (lo === hi) {
      rec.markSorted(lo, QuickLine.base, `Index ${lo} is a one-element range, so it is in place.`);
      return;
    }
    rec.note(QuickLine.pivot, `Choose the pivot a[${hi}] = ${rec.value(hi)}.`, {
      range: span(lo, hi),
      pivot: hi,
    });
    const pivotIndex = partition(lo, hi);
    rec.markSorted(
      pivotIndex,
      QuickLine.settle,
      `Pivot ${rec.value(pivotIndex)} is fixed at index ${pivotIndex}.`,
    );
    rec.note(QuickLine.left, `Quicksort the left side [${lo}, ${pivotIndex - 1}].`, {
      range: span(lo, pivotIndex - 1),
    });
    sort(lo, pivotIndex - 1);
    rec.note(QuickLine.right, `Quicksort the right side [${pivotIndex + 1}, ${hi}].`, {
      range: span(pivotIndex + 1, hi),
    });
    sort(pivotIndex + 1, hi);
  };

  sort(0, n - 1);
  return rec.finish();
}
