import type { AlgorithmMeta, SortAlgorithmId } from './types';

export const BUBBLE_CODE = [
  'for i ← 0 .. n − 1',
  '  swapped ← false',
  '  for j ← 0 .. n − i − 2',
  '    if a[j] > a[j + 1]',
  '      swap a[j], a[j + 1]',
  '      swapped ← true',
  '    mark a[n − i − 1] sorted',
  '    if not swapped, stop',
] as const;

export const BubbleLine = {
  outer: 1,
  reset: 2,
  compare: 4,
  swap: 5,
  flag: 6,
  mark: 7,
  stop: 8,
} as const;

export const INSERTION_CODE = [
  'for i ← 1 .. n − 1',
  '  key ← a[i]',
  '  j ← i − 1',
  '  while j ≥ 0 and a[j] > key',
  '    a[j + 1] ← a[j]',
  '    j ← j − 1',
  '  a[j + 1] ← key',
] as const;

export const InsertionLine = {
  outer: 1,
  key: 2,
  cursor: 3,
  compare: 4,
  shift: 5,
  decrement: 6,
  place: 7,
} as const;

export const MERGE_CODE = [
  'if lo ≥ hi then return',
  'mid ← ⌊(lo + hi) / 2⌋',
  'mergeSort(lo, mid)',
  'mergeSort(mid + 1, hi)',
  'merge the two sorted halves',
  'i ← lo, j ← mid + 1',
  'take the smaller head (left on a tie)',
  'write it back into a[k]',
] as const;

export const MergeLine = {
  base: 1,
  mid: 2,
  left: 3,
  right: 4,
  merge: 5,
  cursors: 6,
  take: 7,
  write: 8,
} as const;

export const QUICK_CODE = [
  'if lo ≥ hi then return',
  'pivot ← a[hi]',
  'i ← lo',
  'for j ← lo .. hi − 1',
  '  if a[j] ≤ pivot',
  '    swap a[i], a[j]; i ← i + 1',
  'swap a[i], a[hi]',
  'quickSort(lo, i − 1)',
  'quickSort(i + 1, hi)',
] as const;

export const QuickLine = {
  base: 1,
  pivot: 2,
  boundary: 3,
  scan: 4,
  compare: 5,
  exchange: 6,
  settle: 7,
  left: 8,
  right: 9,
} as const;

export const HEAP_CODE = [
  'build a max-heap in place',
  'for end ← n − 1 down to 1',
  '  swap a[0], a[end]',
  '  mark a[end] sorted',
  '  siftDown(0, end)',
  'siftDown: while a child exists',
  '  largest ← the bigger child',
  '  if parent ≥ largest, stop',
  '  swap parent down, and repeat',
] as const;

export const HeapLine = {
  build: 1,
  extract: 2,
  swapRoot: 3,
  sorted: 4,
  sift: 5,
  child: 7,
  done: 8,
  sink: 9,
} as const;

export const SORT_ALGORITHMS: readonly AlgorithmMeta[] = [
  {
    id: 'bubble',
    name: 'Bubble Sort',
    blurb: 'Adjacent swaps push the largest unsorted value to the end of each pass.',
    code: BUBBLE_CODE,
    complexity: {
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      trait: 'Stable',
      summary:
        'Best case is a single pass with the early-exit flag, when the array is already sorted. Every other shape is quadratic.',
    },
  },
  {
    id: 'insertion',
    name: 'Insertion Sort',
    blurb: 'Grow a sorted prefix by sliding the next key backward into place.',
    code: INSERTION_CODE,
    complexity: {
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      trait: 'Stable',
      summary:
        'Already-sorted input only compares each new key once. Reversed input shifts every preceding element.',
    },
  },
  {
    id: 'merge',
    name: 'Merge Sort',
    blurb: 'Split in half, sort each half, then merge. Ties keep the left element.',
    code: MERGE_CODE,
    complexity: {
      best: 'O(n log n)',
      average: 'O(n log n)',
      worst: 'O(n log n)',
      space: 'O(n)',
      trait: 'Stable',
      summary:
        'The split tree is always log n levels deep, and each level writes n elements. The auxiliary buffer is why the extra space is linear.',
    },
  },
  {
    id: 'quick',
    name: 'Quick Sort',
    blurb: 'Lomuto partition around the last element, then sort both sides.',
    code: QUICK_CODE,
    complexity: {
      best: 'O(n log n)',
      average: 'O(n log n)',
      worst: 'O(n²)',
      space: 'O(log n) avg',
      trait: 'Unstable',
      summary:
        'The last-element pivot is excellent for teaching: a sorted array produces the worst splits. Average depth of recursion is log n.',
    },
  },
  {
    id: 'heap',
    name: 'Heap Sort',
    blurb: 'Build a max-heap, then repeatedly extract the root into the sorted suffix.',
    code: HEAP_CODE,
    complexity: {
      best: 'O(n log n)',
      average: 'O(n log n)',
      worst: 'O(n log n)',
      space: 'O(1)',
      trait: 'Unstable',
      summary:
        'Heap construction is O(n). Each of the n extract-max steps sifts down in O(log n). Equal keys can pass each other, so the sort is not stable.',
    },
  },
];

export function sortMeta(id: SortAlgorithmId): AlgorithmMeta {
  const meta = SORT_ALGORITHMS.find((algorithm) => algorithm.id === id);
  if (!meta) throw new Error(`Unknown sort algorithm: ${id}`);
  return meta;
}
