export type SortAlgorithmId = 'bubble' | 'insertion' | 'merge' | 'quick' | 'heap';

export type Distribution = 'random' | 'nearly' | 'reversed' | 'few';

/** Visual role of one bar. A bar has exactly one role per snapshot. */
export type BarRole = 'idle' | 'range' | 'compare' | 'swap' | 'write' | 'pivot' | 'sorted';

export interface SortSnapshot {
  readonly values: readonly number[];
  readonly roles: readonly BarRole[];
  readonly range: readonly [number, number] | null;
}

export interface SortMetrics {
  readonly comparisons: number;
  /** Swaps count as one exchange. Assignments that move a value count as one write. */
  readonly writes: number;
}

export interface SortStep {
  readonly snapshot: SortSnapshot;
  readonly metrics: SortMetrics;
  /** 1-based pseudocode line. 0 means no line is active (the opening snapshot). */
  readonly line: number;
  readonly description: string;
}

export interface SortTrace {
  readonly steps: readonly SortStep[];
  readonly result: readonly number[];
  /** Original indices of the values in `result`, used to test stability. */
  readonly resultOrder: readonly number[];
}

export interface SortItem {
  readonly value: number;
  readonly index: number;
}

export interface ComplexityInfo {
  readonly best: string;
  readonly average: string;
  readonly worst: string;
  readonly space: string;
  readonly trait: string;
  readonly summary: string;
}

export interface AlgorithmMeta {
  readonly id: SortAlgorithmId;
  readonly name: string;
  readonly blurb: string;
  readonly code: readonly string[];
  readonly complexity: ComplexityInfo;
}
