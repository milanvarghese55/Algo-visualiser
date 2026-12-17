import { bubbleSort } from './bubbleSort';
import { heapSort } from './heapSort';
import { insertionSort } from './insertionSort';
import { mergeSort } from './mergeSort';
import { quickSort } from './quickSort';
import type { SortAlgorithmId, SortTrace } from './types';

export { bubbleSort } from './bubbleSort';
export { heapSort } from './heapSort';
export { insertionSort } from './insertionSort';
export { mergeSort } from './mergeSort';
export { quickSort } from './quickSort';
export { arrayFromSeed, generateArray } from './presets';
export { SORT_ALGORITHMS, sortMeta } from './meta';
export type {
  AlgorithmMeta,
  BarRole,
  ComplexityInfo,
  Distribution,
  SortAlgorithmId,
  SortMetrics,
  SortSnapshot,
  SortStep,
  SortTrace,
} from './types';

const RUNNERS: Record<SortAlgorithmId, (input: readonly number[]) => SortTrace> = {
  bubble: bubbleSort,
  insertion: insertionSort,
  merge: mergeSort,
  quick: quickSort,
  heap: heapSort,
};

export function runSort(id: SortAlgorithmId, input: readonly number[]): SortTrace {
  return RUNNERS[id](input);
}
