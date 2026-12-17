import { aStar } from './astar';
import { breadthFirstSearch } from './bfs';
import { depthFirstSearch } from './dfs';
import { dijkstra } from './dijkstra';
import type { GridModel, PathAlgorithmId, PathTrace } from './types';

export { aStar } from './astar';
export { breadthFirstSearch } from './bfs';
export { depthFirstSearch } from './dfs';
export { dijkstra } from './dijkstra';
export { MinHeap } from './heap';
export {
  DEFAULT_COLS,
  DEFAULT_ROWS,
  MIN_STEP_COST,
  TERRAIN_WEIGHT,
  clearGrid,
  createGrid,
  entryCost,
  inBounds,
  isReachable,
  keyOf,
  manhattan,
  moveEndpoint,
  neighbors,
  paint,
  pathCost,
  sameCoord,
} from './grid';
export type { PaintTool } from './grid';
export { randomWalls, recursiveDivision, weightedTerrain } from './mazes';
export { PATH_ALGORITHMS, pathMeta } from './meta';
export type {
  AlgorithmMeta,
  CellKind,
  ComplexityInfo,
  Coord,
  GridModel,
  PathAlgorithmId,
  PathMetrics,
  PathPhase,
  PathSnapshot,
  PathStep,
  PathTrace,
} from './types';

const RUNNERS: Record<PathAlgorithmId, (grid: GridModel) => PathTrace> = {
  bfs: breadthFirstSearch,
  dfs: depthFirstSearch,
  dijkstra,
  astar: aStar,
};

export function runPath(id: PathAlgorithmId, grid: GridModel): PathTrace {
  return RUNNERS[id](grid);
}
