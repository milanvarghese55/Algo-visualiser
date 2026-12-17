import { entryCost, keyOf, neighbors } from './grid';
import { MinHeap } from './heap';
import { completeTrace, PathRecorder } from './trace';
import type { Coord, GridModel, PathTrace } from './types';

export interface WeightedLines {
  readonly init: number;
  readonly pop: number;
  readonly finalize: number;
  readonly found: number;
  readonly scan: number;
  readonly relax: number;
  readonly missing: number;
  readonly heuristicNote?: number;
}

/**
 * Shared best-first search. Dijkstra passes a zero heuristic; A* passes Manhattan.
 * The heap may contain stale entries. The first time a cell is finalized, its g is optimal.
 */
export function weightedSearch(
  grid: GridModel,
  heuristic: (coord: Coord) => number,
  lines: WeightedLines,
  label: string,
): PathTrace {
  const recorder = new PathRecorder();
  const startKey = keyOf(grid.start);
  const targetKey = keyOf(grid.target);
  const dist = new Map<string, number>([[startKey, 0]]);
  const parent = new Map<string, string | null>([[startKey, null]]);
  const heap = new MinHeap();
  const startH = heuristic(grid.start);
  heap.push({ key: startKey, g: 0, h: startH, f: startH, coord: grid.start });
  const open = new Map<string, Coord>([[startKey, grid.start]]);
  const finalized = new Set<string>();
  const visited: Coord[] = [];
  let found = false;

  recorder.push({
    line: lines.init,
    description:
      lines.heuristicNote === undefined
        ? `${label}: distance to the start is 0. Push it onto the heap.`
        : `${label}: g(start) = 0 and h(start) = ${startH}. Push it with f = ${startH}.`,
    current: null,
    frontier: [grid.start],
    visited,
    path: [],
    phase: 'search',
    visitedCount: 0,
    pathLength: 0,
    pathCost: 0,
  });

  if (lines.heuristicNote !== undefined) {
    recorder.push({
      line: lines.heuristicNote,
      description:
        'h is Manhattan distance. It never exceeds the true remaining cost, so A* stays optimal.',
      current: grid.start,
      frontier: [grid.start],
      visited,
      path: [],
      phase: 'search',
      visitedCount: 0,
      pathLength: 0,
      pathCost: 0,
    });
  }

  while (heap.size > 0) {
    const node = heap.pop();
    if (!node) break;
    if (finalized.has(node.key)) continue;
    if (node.g !== dist.get(node.key)) continue;

    finalized.add(node.key);
    open.delete(node.key);
    visited.push(node.coord);
    const frontier = [...open.values()];

    recorder.push({
      line: lines.pop,
      description: `Settle (${node.coord.row}, ${node.coord.col}) at cost ${node.g}${
        lines.heuristicNote === undefined ? '' : `, f = ${node.f}`
      }.`,
      current: node.coord,
      frontier,
      visited,
      path: [],
      phase: 'search',
      visitedCount: visited.length,
      pathLength: 0,
      pathCost: 0,
    });
    recorder.push({
      line: lines.finalize,
      description: `(${node.coord.row}, ${node.coord.col}) moves into the closed set.`,
      current: node.coord,
      frontier,
      visited,
      path: [],
      phase: 'search',
      visitedCount: visited.length,
      pathLength: 0,
      pathCost: 0,
    });

    if (node.key === targetKey) {
      found = true;
      recorder.push({
        line: lines.found,
        description: `The target is settled. Its cheapest cost is ${node.g}.`,
        current: node.coord,
        frontier,
        visited,
        path: [],
        phase: 'search',
        visitedCount: visited.length,
        pathLength: 0,
        pathCost: 0,
      });
      break;
    }

    const nextCells = neighbors(grid, node.coord).filter((coord) => !finalized.has(keyOf(coord)));
    recorder.push({
      line: lines.scan,
      description:
        nextCells.length === 0
          ? `(${node.coord.row}, ${node.coord.col}) has no unsettled neighbors.`
          : `Relax the neighbors of (${node.coord.row}, ${node.coord.col}).`,
      current: node.coord,
      frontier,
      visited,
      path: [],
      phase: 'search',
      visitedCount: visited.length,
      pathLength: 0,
      pathCost: 0,
    });

    for (const next of nextCells) {
      const nextKey = keyOf(next);
      const weight = entryCost(grid, next);
      const alt = node.g + weight;
      const previous = dist.get(nextKey) ?? Number.POSITIVE_INFINITY;
      if (alt >= previous) continue;
      dist.set(nextKey, alt);
      parent.set(nextKey, node.key);
      const h = heuristic(next);
      heap.push({ key: nextKey, g: alt, h, f: alt + h, coord: next });
      open.set(nextKey, next);
      const improved = Number.isFinite(previous);
      recorder.push({
        line: lines.relax,
        description: improved
          ? `Relax (${next.row}, ${next.col}): ${previous} → ${alt} (step cost ${weight}).`
          : `Discover (${next.row}, ${next.col}) with cost ${alt} (step cost ${weight}).`,
        current: node.coord,
        frontier: [...open.values()],
        visited,
        path: [],
        phase: 'search',
        visitedCount: visited.length,
        pathLength: 0,
        pathCost: 0,
      });
    }
  }

  return completeTrace(recorder, grid, parent, found, visited, lines.found, lines.missing);
}
