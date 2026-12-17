import { HeapLine } from './meta';
import { SortRecorder } from './recorder';
import type { SortTrace } from './types';

/** In-place heapsort. The heap occupies the prefix; the sorted suffix grows from the right. */
export function heapSort(input: readonly number[]): SortTrace {
  const rec = new SortRecorder(input);
  const n = rec.length;

  if (n <= 1) {
    rec.markAllSorted(
      HeapLine.build,
      n === 0 ? 'An empty array is already sorted.' : 'A single element is already sorted.',
    );
    return rec.finish();
  }

  const siftDown = (start: number, heapSize: number): void => {
    const range: readonly [number, number] = [0, heapSize - 1];
    rec.note(HeapLine.sift, `Sift down from index ${start}. The heap is [0, ${heapSize - 1}].`, {
      range,
    });
    let index = start;
    while (true) {
      const left = 2 * index + 1;
      const right = left + 1;
      let largest = index;

      if (left < heapSize) {
        const diff = rec.compare(
          left,
          largest,
          HeapLine.child,
          `Compare left child a[${left}] = ${rec.value(left)} with a[${largest}] = ${rec.value(largest)}.`,
          { range },
        );
        if (diff > 0) largest = left;
      }
      if (right < heapSize) {
        const diff = rec.compare(
          right,
          largest,
          HeapLine.child,
          `Compare right child a[${right}] = ${rec.value(right)} with a[${largest}] = ${rec.value(largest)}.`,
          { range },
        );
        if (diff > 0) largest = right;
      }

      if (largest === index) {
        rec.note(
          HeapLine.done,
          `a[${index}] = ${rec.value(index)} is at least as large as its children.`,
          {
            range,
          },
        );
        break;
      }

      const parent = rec.value(index);
      const child = rec.value(largest);
      rec.swap(
        index,
        largest,
        HeapLine.sink,
        `Swap ${parent} down with the larger child ${child}.`,
        {
          range,
        },
      );
      index = largest;
    }
  };

  rec.note(HeapLine.build, 'Build a max-heap so the largest value sits at the root.', {
    range: [0, n - 1],
  });
  for (let start = Math.floor(n / 2) - 1; start >= 0; start -= 1) siftDown(start, n);

  for (let end = n - 1; end > 0; end -= 1) {
    const range: readonly [number, number] = [0, end];
    rec.note(HeapLine.extract, `Extract the root. ${rec.value(0)} belongs at index ${end}.`, {
      range,
    });
    const root = rec.value(0);
    const tail = rec.value(end);
    rec.swap(0, end, HeapLine.swapRoot, `Swap root ${root} with a[${end}] = ${tail}.`, { range });
    rec.markSorted(end, HeapLine.sorted, `Index ${end} is in its final position.`);
    siftDown(0, end);
  }

  rec.markSorted(0, HeapLine.sorted, 'The last remaining element is in place.');
  return rec.finish();
}
