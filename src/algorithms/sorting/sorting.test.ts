import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../lib/rng';
import {
  SORT_ALGORITHMS,
  bubbleSort,
  generateArray,
  heapSort,
  insertionSort,
  mergeSort,
  quickSort,
  runSort,
  type SortAlgorithmId,
  type SortTrace,
} from './index';

const algorithms: Record<SortAlgorithmId, (input: readonly number[]) => SortTrace> = {
  bubble: bubbleSort,
  insertion: insertionSort,
  merge: mergeSort,
  quick: quickSort,
  heap: heapSort,
};

function sortedCopy(input: readonly number[]): number[] {
  return [...input].sort((a, b) => a - b);
}

function expectSorted(trace: SortTrace, input: readonly number[]): void {
  expect(trace.result).toEqual(sortedCopy(input));
  expect(trace.steps[trace.steps.length - 1]?.snapshot.values).toEqual(sortedCopy(input));
  expect(trace.steps[0]?.snapshot.values).toEqual([...input]);
  expect(trace.resultOrder).toHaveLength(input.length);
  for (const step of trace.steps) {
    expect(step.snapshot.values).toHaveLength(input.length);
    expect(step.snapshot.roles).toHaveLength(input.length);
    expect(step.description.length).toBeGreaterThan(0);
    expect(step.metrics.comparisons).toBeGreaterThanOrEqual(0);
    expect(step.metrics.writes).toBeGreaterThanOrEqual(0);
  }
  const last = trace.steps[trace.steps.length - 1];
  expect(last?.snapshot.roles.every((role) => role === 'sorted' || input.length === 0)).toBe(true);
}

function originalIndices(trace: SortTrace, value: number): number[] {
  return trace.resultOrder.filter((_, index) => trace.result[index] === value);
}

describe.each(Object.entries(algorithms))('%s', (name, sort) => {
  const id = name as SortAlgorithmId;

  it('sorts the required edge cases', () => {
    const cases = [
      [],
      [4],
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [2, 2, 2, 2],
      [5, 1, 5, 3, 5, 2],
      [3, 1, 2],
      [0, -2, 8, -2, 5],
    ];
    for (const input of cases) expectSorted(sort(input), input);
  });

  it('matches a reference sort on random arrays, including duplicates', () => {
    const rng = mulberry32(id.length * 17 + 3);
    for (let n = 0; n <= 16; n += 1) {
      for (let trial = 0; trial < 4; trial += 1) {
        const input = Array.from({ length: n }, () => Math.floor(rng() * 9) - 2);
        expectSorted(sort(input), input);
      }
    }
  });

  it('records an in-range pseudocode line on every step', () => {
    const code = SORT_ALGORITHMS.find((algorithm) => algorithm.id === id)?.code ?? [];
    const trace = sort([4, 1, 3, 2, 2]);
    for (const step of trace.steps) {
      expect(step.line).toBeGreaterThanOrEqual(0);
      expect(step.line).toBeLessThanOrEqual(code.length);
    }
  });

  it('stores independent snapshots', () => {
    const trace = sort([5, 1, 4, 2]);
    const first = [...trace.steps[0].snapshot.values];
    (trace.steps[0].snapshot.values as number[])[0] = -999;
    expect(trace.steps[1]?.snapshot.values[0]).not.toBe(-999);
    expect(trace.result[0]).not.toBe(-999);
    expect(first[0]).toBe(5);
  });
});

describe('stability and exact costs', () => {
  const tagged = [2, 1, 2, 2, 0, 1];

  it('keeps equal elements in their original order for the stable sorts', () => {
    for (const sort of [bubbleSort, insertionSort, mergeSort]) {
      const trace = sort(tagged);
      expect(originalIndices(trace, 2)).toEqual([0, 2, 3]);
      expect(originalIndices(trace, 1)).toEqual([1, 5]);
    }
  });

  it('bubble sort exits after one pass on sorted input', () => {
    const trace = bubbleSort([1, 2, 3, 4, 5]);
    const last = trace.steps[trace.steps.length - 1];
    expect(last?.metrics.comparisons).toBe(4);
    expect(last?.metrics.writes).toBe(0);
  });

  it('bubble sort swaps once per inversion on reversed input', () => {
    const trace = bubbleSort([5, 4, 3, 2, 1]);
    const last = trace.steps[trace.steps.length - 1];
    expect(last?.metrics.comparisons).toBe(10);
    expect(last?.metrics.writes).toBe(10);
  });

  it('insertion sort does not move values that are already sorted', () => {
    const trace = insertionSort([1, 2, 3, 4, 5]);
    const last = trace.steps[trace.steps.length - 1];
    expect(last?.metrics.comparisons).toBe(4);
    expect(last?.metrics.writes).toBe(0);
  });

  it('merge sort still writes on sorted input because every merge copies back', () => {
    const trace = mergeSort([1, 2, 3, 4]);
    const last = trace.steps[trace.steps.length - 1];
    expect(last?.metrics.writes).toBeGreaterThan(0);
    expect(trace.resultOrder).toEqual([0, 1, 2, 3]);
  });

  it('does not mutate the caller’s array', () => {
    const input = [3, 1, 2];
    runSort('quick', input);
    expect(input).toEqual([3, 1, 2]);
  });
});

describe('generateArray', () => {
  it('is deterministic for a seed and honors each distribution', () => {
    const rng = () => mulberry32(9)();
    expect(generateArray(0, 'random', rng)).toEqual([]);
    const randomA = generateArray(12, 'random', mulberry32(4));
    const randomB = generateArray(12, 'random', mulberry32(4));
    expect(randomA).toEqual(randomB);
    expect(randomA).toHaveLength(12);
    expect(randomA.every((value) => value >= 8 && value <= 99)).toBe(true);

    const reversed = generateArray(10, 'reversed', mulberry32(2));
    expect(reversed).toEqual([...reversed].sort((a, b) => b - a));

    const few = generateArray(15, 'few', mulberry32(6));
    expect(new Set(few).size).toBeLessThanOrEqual(5);
    expect(few.every((value) => [18, 36, 54, 72, 90].includes(value))).toBe(true);

    const nearly = generateArray(20, 'nearly', mulberry32(7));
    expect(nearly).toHaveLength(20);
  });
});
