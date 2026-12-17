import { DijkstraLine } from './meta';
import type { GridModel, PathTrace } from './types';
import { weightedSearch } from './weighted';

export function dijkstra(grid: GridModel): PathTrace {
  return weightedSearch(grid, () => 0, DijkstraLine, 'Dijkstra');
}
