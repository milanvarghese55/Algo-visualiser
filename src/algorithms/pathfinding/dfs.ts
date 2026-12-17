import { keyOf, neighbors } from './grid';
import { DfsLine } from './meta';
import { completeTrace, PathRecorder } from './trace';
import type { Coord, GridModel, PathTrace } from './types';

/**
 * Iterative DFS. Neighbors are pushed west-to-north so the next pop explores north first.
 * The resulting path is whatever branch reaches the target, not a shortest path.
 */
export function depthFirstSearch(grid: GridModel): PathTrace {
  const recorder = new PathRecorder();
  const targetKey = keyOf(grid.target);
  const stack: Coord[] = [grid.start];
  const discovered = new Set<string>([keyOf(grid.start)]);
  const parent = new Map<string, string | null>([[keyOf(grid.start), null]]);
  const expanded = new Set<string>();
  const visited: Coord[] = [];
  let found = false;

  recorder.push({
    line: DfsLine.init,
    description: 'Push the start onto the stack. DFS will dive before it backtracks.',
    current: null,
    frontier: stack,
    visited,
    path: [],
    phase: 'search',
    visitedCount: 0,
    pathLength: 0,
    pathCost: 0,
  });

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) break;
    const currentKey = keyOf(current);
    if (expanded.has(currentKey)) continue;
    expanded.add(currentKey);
    visited.push(current);
    const frontier = stack.filter((coord) => !expanded.has(keyOf(coord)));

    recorder.push({
      line: DfsLine.pop,
      description: `Pop (${current.row}, ${current.col}) and expand it.`,
      current,
      frontier,
      visited,
      path: [],
      phase: 'search',
      visitedCount: visited.length,
      pathLength: 0,
      pathCost: 0,
    });
    recorder.push({
      line: DfsLine.expand,
      description: `Mark (${current.row}, ${current.col}) expanded so it is not pushed again.`,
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
        line: DfsLine.found,
        description: 'The target was reached. This route is not guaranteed to be short or cheap.',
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
      line: DfsLine.scan,
      description:
        nextCells.length === 0
          ? `(${current.row}, ${current.col}) is a dead end. Backtrack.`
          : `Push the open neighbors of (${current.row}, ${current.col}).`,
      current,
      frontier,
      visited,
      path: [],
      phase: 'search',
      visitedCount: visited.length,
      pathLength: 0,
      pathCost: 0,
    });

    for (let index = nextCells.length - 1; index >= 0; index -= 1) {
      const next = nextCells[index];
      const nextKey = keyOf(next);
      if (discovered.has(nextKey)) continue;
      discovered.add(nextKey);
      parent.set(nextKey, currentKey);
      stack.push(next);
      recorder.push({
        line: DfsLine.push,
        description: `Push (${next.row}, ${next.col}). It will be expanded before older stack entries.`,
        current,
        frontier: stack.filter((coord) => !expanded.has(keyOf(coord))),
        visited,
        path: [],
        phase: 'search',
        visitedCount: visited.length,
        pathLength: 0,
        pathCost: 0,
      });
    }
  }

  return completeTrace(recorder, grid, parent, found, visited, DfsLine.found, DfsLine.missing);
}
