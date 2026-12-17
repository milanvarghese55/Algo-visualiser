import { pathCost, reconstructPath } from './grid';
import type { Coord, GridModel, PathPhase, PathStep, PathTrace } from './types';

interface PushInput {
  line: number;
  description: string;
  current: Coord | null;
  frontier: readonly Coord[];
  visited: readonly Coord[];
  path: readonly Coord[];
  phase: PathPhase;
  visitedCount: number;
  pathLength: number;
  pathCost: number;
}

function copyCoord(coord: Coord): Coord {
  return { row: coord.row, col: coord.col };
}

export class PathRecorder {
  readonly steps: PathStep[] = [];

  push(input: PushInput): void {
    this.steps.push({
      snapshot: {
        current: input.current ? copyCoord(input.current) : null,
        frontier: input.frontier.map(copyCoord),
        visited: input.visited.map(copyCoord),
        path: input.path.map(copyCoord),
        phase: input.phase,
      },
      metrics: {
        visited: input.visitedCount,
        pathLength: input.pathLength,
        pathCost: input.pathCost,
      },
      line: input.line,
      description: input.description,
    });
  }
}

export function completeTrace(
  recorder: PathRecorder,
  grid: GridModel,
  parent: ReadonlyMap<string, string | null>,
  found: boolean,
  visited: readonly Coord[],
  reconstructLine: number,
  missingLine: number,
): PathTrace {
  if (!found) {
    recorder.push({
      line: missingLine,
      description: 'The frontier emptied before the target was expanded. No path exists.',
      current: null,
      frontier: [],
      visited,
      path: [],
      phase: 'done',
      visitedCount: visited.length,
      pathLength: 0,
      pathCost: 0,
    });
    return {
      steps: recorder.steps,
      found: false,
      path: [],
      cost: 0,
      visitedCount: visited.length,
    };
  }

  const path = reconstructPath(parent, grid.target);
  const cost = pathCost(grid, path);
  for (let index = 0; index < path.length; index += 1) {
    const partial = path.slice(0, index + 1);
    const last = index === path.length - 1;
    recorder.push({
      line: reconstructLine,
      description: last
        ? `Path complete: ${path.length - 1} steps, terrain cost ${cost}.`
        : `Retrace parents through (${path[index].row}, ${path[index].col}).`,
      current: path[index],
      frontier: [],
      visited,
      path: partial,
      phase: last ? 'done' : 'path',
      visitedCount: visited.length,
      pathLength: Math.max(0, partial.length - 1),
      pathCost: pathCost(grid, partial),
    });
  }

  return {
    steps: recorder.steps,
    found: true,
    path,
    cost,
    visitedCount: visited.length,
  };
}
