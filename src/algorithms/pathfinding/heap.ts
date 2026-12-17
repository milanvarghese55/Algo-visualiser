import type { Coord } from './types';

export interface HeapEntry {
  readonly key: string;
  readonly g: number;
  readonly h: number;
  readonly f: number;
  readonly coord: Coord;
}

/** Binary min-heap ordered by f, then h, then g. Callers may push duplicates and skip stale pops. */
export class MinHeap {
  private readonly data: HeapEntry[] = [];

  get size(): number {
    return this.data.length;
  }

  push(entry: HeapEntry): void {
    this.data.push(entry);
    this.siftUp(this.data.length - 1);
  }

  pop(): HeapEntry | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop();
    if (last === undefined || this.data.length === 0) return top;
    this.data[0] = last;
    this.siftDown(0);
    return top;
  }

  private better(a: HeapEntry, b: HeapEntry): boolean {
    if (a.f !== b.f) return a.f < b.f;
    if (a.h !== b.h) return a.h < b.h;
    return a.g < b.g;
  }

  private siftUp(index: number): void {
    let cursor = index;
    while (cursor > 0) {
      const parent = Math.floor((cursor - 1) / 2);
      if (!this.better(this.data[cursor], this.data[parent])) break;
      this.swap(cursor, parent);
      cursor = parent;
    }
  }

  private siftDown(index: number): void {
    let cursor = index;
    const count = this.data.length;
    while (true) {
      let best = cursor;
      const left = cursor * 2 + 1;
      const right = left + 1;
      if (left < count && this.better(this.data[left], this.data[best])) best = left;
      if (right < count && this.better(this.data[right], this.data[best])) best = right;
      if (best === cursor) break;
      this.swap(cursor, best);
      cursor = best;
    }
  }

  private swap(i: number, j: number): void {
    const tmp = this.data[i];
    this.data[i] = this.data[j];
    this.data[j] = tmp;
  }
}
