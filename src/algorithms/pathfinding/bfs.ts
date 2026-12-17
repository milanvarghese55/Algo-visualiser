import { keyOf, neighbors } from './grid';
import { BfsLine } from './meta';
import { completeTrace, PathRecorder } from './trace';
import type { Coord, GridModel, PathTrace } from './types';

/** BFS with an index-based queue, so dequeue is O(1). Weights are ignored: every step is one hop. */
export function breadthFirstSearch(grid: GridModel): PathTrace {
  const recorder = new PathRecorder();
  const targetKey = keyOf(grid.target);
  const queue: Coord[] = [grid.start];
  let head = 0;
  const discovered = new Set<string>([keyOf(grid.start)]);
  const parent = new Map<string, string | null>([[keyOf(grid.start), null]]);
  const visited: Coord[] = [];
  let found = false;

  recorder.push({
    line: BfsLine.init,
    description: 'Enqueue the start. The queue is the frontier, and every edge will cost one hop.',
    current: null,
    frontier: queue,
    visited,
    path: [],
    phase: 'search',
    visitedCount: 0,
    pathLength: 0,
    pathCost: 0,
  });

  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    const frontier = queue.slice(head);
    visited.push(current);
    const currentKey = keyOf(current);
    recorder.push({
      line: BfsLine.dequeue,
      description: `Expand (${current.row}, ${current.col}). It leaves the frontier.`,
      current,
      frontier,
      visited,
      path: [],
      phase: 'search',
      visitedCount: visited.length,
      pathLength: 0,
      pathCost: 0,
    });

    if (currentKey === targetKey) {
      found = true;
      recorder.push({
        line: BfsLine.found,
        description: 'The target is dequeued. No fewer hops can reach it.',
        current,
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

    const nextCells = neighbors(grid, current);
    recorder.push({
      line: BfsLine.scan,
      description:
        nextCells.length === 0
          ? `(${current.row}, ${current.col}) has no open neighbors.`
          : `Inspect ${nextCells.length} open neighbor${nextCells.length === 1 ? '' : 's'}.`,
      current,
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
      if (discovered.has(nextKey)) continue;
      discovered.add(nextKey);
      parent.set(nextKey, currentKey);
      queue.push(next);
      recorder.push({
        line: BfsLine.discover,
        description: `Discover (${next.row}, ${next.col}) from (${current.row}, ${current.col}).`,
        current,
        frontier: queue.slice(head),
        visited,
        path: [],
        phase: 'search',
        visitedCount: visited.length,
        pathLength: 0,
        pathCost: 0,
      });
      recorder.push({
        line: BfsLine.enqueue,
        description: `Enqueue (${next.row}, ${next.col}).`,
        current,
        frontier: queue.slice(head),
        visited,
        path: [],
        phase: 'search',
        visitedCount: visited.length,
        pathLength: 0,
        pathCost: 0,
      });
    }
  }

  return completeTrace(recorder, grid, parent, found, visited, BfsLine.found, BfsLine.missing);
}
