import { MergeLine } from './meta';
import { SortRecorder } from './recorder';
import type { SortItem, SortTrace } from './types';

/** Top-down merge sort. On a tie the left half is taken, which keeps the sort stable. */
export function mergeSort(input: readonly number[]): SortTrace {
  const rec = new SortRecorder(input);
  const n = rec.length;

  if (n <= 1) {
    rec.markAllSorted(
      MergeLine.base,
      n === 0 ? 'An empty array is already sorted.' : 'A single element is already sorted.',
    );
    return rec.finish();
  }

  const aux: SortItem[] = rec.items.map((item) => item);

  const merge = (lo: number, mid: number, hi: number): void => {
    const range: readonly [number, number] = [lo, hi];
    rec.note(MergeLine.merge, `Merge the sorted runs [${lo}, ${mid}] and [${mid + 1}, ${hi}].`, {
      range,
    });
    for (let k = lo; k <= hi; k += 1) aux[k] = rec.item(k);

    let i = lo;
    let j = mid + 1;
    rec.note(MergeLine.cursors, `i ← ${lo}, j ← ${mid + 1}.`, { range });

    for (let k = lo; k <= hi; k += 1) {
      let taken: SortItem;
      if (i > mid) {
        taken = aux[j];
        j += 1;
        rec.note(MergeLine.take, `Left run is empty. Take ${taken.value} from the right.`, {
          range,
        });
      } else if (j > hi) {
        taken = aux[i];
        i += 1;
        rec.note(MergeLine.take, `Right run is empty. Take ${taken.value} from the left.`, {
          range,
        });
      } else if (aux[j].value < aux[i].value) {
        taken = aux[j];
        rec.countComparison(
          MergeLine.take,
          `Compare ${aux[i].value} (left) with ${aux[j].value} (right). Take the right.`,
          k,
          { range },
        );
        j += 1;
      } else {
        taken = aux[i];
        const tie = aux[i].value === aux[j].value;
        rec.countComparison(
          MergeLine.take,
          tie
            ? `Tie on ${aux[i].value}. Keep the left element so the sort stays stable.`
            : `Compare ${aux[i].value} (left) with ${aux[j].value} (right). Take the left.`,
          k,
          { range },
        );
        i += 1;
      }
      rec.writeAt(k, taken, MergeLine.write, `Write ${taken.value} into a[${k}].`, {
        range,
        forceWrite: true,
      });
    }
  };

  const sort = (lo: number, hi: number): void => {
    if (lo >= hi) {
      rec.note(
        MergeLine.base,
        lo === hi ? `Base case: a[${lo}] is a run of length 1.` : 'Empty range, nothing to sort.',
        { range: lo === hi ? [lo, hi] : null },
      );
      return;
    }
    const mid = Math.floor((lo + hi) / 2);
    rec.note(MergeLine.mid, `Split [${lo}, ${hi}] at mid ${mid}.`, { range: [lo, hi] });
    rec.note(MergeLine.left, `Sort the left half [${lo}, ${mid}].`, { range: [lo, mid] });
    sort(lo, mid);
    rec.note(MergeLine.right, `Sort the right half [${mid + 1}, ${hi}].`, {
      range: [mid + 1, hi],
    });
    sort(mid + 1, hi);
    merge(lo, mid, hi);
  };

  sort(0, n - 1);
  rec.markAllSorted(
    MergeLine.write,
    'Both halves of the full array are merged. Sorting is finished.',
  );
  return rec.finish();
}
