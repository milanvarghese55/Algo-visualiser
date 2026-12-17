import { manhattan, MIN_STEP_COST } from './grid';
import { AstarLine } from './meta';
import type { GridModel, PathTrace } from './types';
import { weightedSearch } from './weighted';

/** A* with a consistent Manhattan heuristic scaled by the cheapest possible step. */
export function aStar(grid: GridModel): PathTrace {
  return weightedSearch(
    grid,
    (coord) => manhattan(coord, grid.target) * MIN_STEP_COST,
    {
      init: AstarLine.init,
      pop: AstarLine.pop,
      finalize: AstarLine.finalize,
      found: AstarLine.found,
      scan: AstarLine.scan,
      relax: AstarLine.relax,
      missing: AstarLine.missing,
      heuristicNote: AstarLine.heuristic,
    },
    'A*',
  );
}
