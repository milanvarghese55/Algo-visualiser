export type PathAlgorithmId = 'bfs' | 'dfs' | 'dijkstra' | 'astar';

export type CellKind = 'empty' | 'wall' | 'weight';

export type PathPhase = 'search' | 'path' | 'done';

export interface Coord {
  readonly row: number;
  readonly col: number;
}

export interface GridModel {
  readonly rows: number;
  readonly cols: number;
  readonly cells: readonly (readonly CellKind[])[];
  readonly start: Coord;
  readonly target: Coord;
}

export interface PathSnapshot {
  readonly current: Coord | null;
  readonly frontier: readonly Coord[];
  readonly visited: readonly Coord[];
  readonly path: readonly Coord[];
  readonly phase: PathPhase;
}

export interface PathMetrics {
  readonly visited: number;
  readonly pathLength: number;
  readonly pathCost: number;
}

export interface PathStep {
  readonly snapshot: PathSnapshot;
  readonly metrics: PathMetrics;
  readonly line: number;
  readonly description: string;
}

export interface PathTrace {
  readonly steps: readonly PathStep[];
  readonly found: boolean;
  readonly path: readonly Coord[];
  readonly cost: number;
  readonly visitedCount: number;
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
  readonly id: PathAlgorithmId;
  readonly name: string;
  readonly blurb: string;
  readonly code: readonly string[];
  readonly complexity: ComplexityInfo;
}
