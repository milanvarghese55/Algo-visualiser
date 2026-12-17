import type { BarRole, SortItem, SortStep, SortTrace } from './types';

interface ShotOptions {
  range?: readonly [number, number] | null;
  pivot?: number;
  /** Count the assignment even when the same item is written back (merge does this). */
  forceWrite?: boolean;
}

/**
 * Mutable working array plus an append-only list of immutable snapshots.
 * Algorithms never touch React; the UI only reads `steps`.
 */
export class SortRecorder {
  readonly items: SortItem[];
  private readonly steps: SortStep[] = [];
  private comparisons = 0;
  private writes = 0;
  private readonly sorted = new Set<number>();

  constructor(input: readonly number[]) {
    this.items = input.map((value, index) => ({ value, index }));
    this.push(
      0,
      input.length === 0 ? 'Start with an empty array.' : 'Start with the input array.',
      {},
    );
  }

  get length(): number {
    return this.items.length;
  }

  value(index: number): number {
    return this.items[index].value;
  }

  item(index: number): SortItem {
    return this.items[index];
  }

  note(line: number, description: string, options?: Pick<ShotOptions, 'range' | 'pivot'>): void {
    this.push(line, description, {}, options);
  }

  /** Compare a[i] and a[j]. Returns a[i] − a[j]. */
  compare(
    i: number,
    j: number,
    line: number,
    description: string,
    options?: Pick<ShotOptions, 'range' | 'pivot'>,
  ): number {
    this.comparisons += 1;
    this.push(line, description, { [i]: 'compare', [j]: 'compare' }, options);
    return this.items[i].value - this.items[j].value;
  }

  /** Compare a[index] with a key held outside the array (insertion sort). */
  compareToKey(
    index: number,
    key: number,
    hole: number,
    line: number,
    description: string,
    options?: Pick<ShotOptions, 'range'>,
  ): number {
    this.comparisons += 1;
    const roles: Partial<Record<number, BarRole>> = { [index]: 'compare', [hole]: 'pivot' };
    this.push(line, description, roles, options);
    return this.items[index].value - key;
  }

  /** Count a comparison whose operands live in the auxiliary buffer. */
  countComparison(
    line: number,
    description: string,
    highlight: number,
    options?: Pick<ShotOptions, 'range'>,
  ): void {
    this.comparisons += 1;
    this.push(line, description, { [highlight]: 'compare' }, options);
  }

  swap(
    i: number,
    j: number,
    line: number,
    description: string,
    options?: Pick<ShotOptions, 'range' | 'pivot'>,
  ): void {
    if (i === j) return;
    const left = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = left;
    this.writes += 1;
    this.push(line, description, { [i]: 'swap', [j]: 'swap' }, options);
  }

  writeAt(
    index: number,
    item: SortItem,
    line: number,
    description: string,
    options?: ShotOptions,
  ): void {
    const changed = this.items[index] !== item;
    this.items[index] = item;
    if (changed || options?.forceWrite) this.writes += 1;
    this.push(line, description, { [index]: 'write' }, options);
  }

  markSorted(index: number, line: number, description: string): void {
    if (index >= 0 && index < this.items.length) this.sorted.add(index);
    this.push(line, description, {});
  }

  markAllSorted(line: number, description: string): void {
    for (let index = 0; index < this.items.length; index += 1) this.sorted.add(index);
    this.push(line, description, {});
  }

  finish(): SortTrace {
    const allSorted =
      this.items.length === 0 || this.items.every((_, index) => this.sorted.has(index));
    if (!allSorted) {
      const line = this.steps[this.steps.length - 1]?.line ?? 1;
      this.markAllSorted(line, 'Every element is in its final position.');
    }
    return {
      steps: this.steps,
      result: this.items.map((item) => item.value),
      resultOrder: this.items.map((item) => item.index),
    };
  }

  private push(
    line: number,
    description: string,
    marks: Partial<Record<number, BarRole>>,
    options?: ShotOptions,
  ): void {
    const range = options?.range && options.range[0] <= options.range[1] ? options.range : null;
    const values = this.items.map((item) => item.value);
    const roles: BarRole[] = values.map((_, index) => {
      const explicit = marks[index];
      if (explicit) return explicit;
      if (options?.pivot === index) return 'pivot';
      if (this.sorted.has(index)) return 'sorted';
      if (range && index >= range[0] && index <= range[1]) return 'range';
      return 'idle';
    });
    this.steps.push({
      snapshot: { values, roles, range },
      metrics: { comparisons: this.comparisons, writes: this.writes },
      line,
      description,
    });
  }
}
