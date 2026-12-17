import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../lib/rng';
import { MinHeap } from './heap';
import {
  PATH_ALGORITHMS,
  TERRAIN_WEIGHT,
  aStar,
  breadthFirstSearch,
  clearGrid,
  createGrid,
  depthFirstSearch,
  dijkstra,
  entryCost,
  isReachable,
  keyOf,
  moveEndpoint,
  neighbors,
  paint,
  pathCost,
  randomWalls,
  recursiveDivision,
  runPath,
  weightedTerrain,
  type Coord,
  type GridModel,
  type PathAlgorithmId,
  type PathTrace,
} from './index';

function hops(trace: PathTrace): number {
  return trace.found ? trace.path.length - 1 : -1;
}

function assertAdjacent(path: readonly Coord[]): void {
  for (let index = 1; index < path.length; index += 1) {
    const delta =
      Math.abs(path[index].row - path[index - 1].row) +
      Math.abs(path[index].col - path[index - 1].col);
    expect(delta).toBe(1);
  }
}

function assertTrace(trace: PathTrace, grid: GridModel, id: PathAlgorithmId): void {
  const code = PATH_ALGORITHMS.find((algorithm) => algorithm.id === id)?.code ?? [];
  expect(trace.steps.length).toBeGreaterThan(0);
  for (const step of trace.steps) {
    expect(step.line).toBeGreaterThanOrEqual(0);
    expect(step.line).toBeLessThanOrEqual(code.length);
    expect(step.description.length).toBeGreaterThan(0);
  }
  const last = trace.steps[trace.steps.length - 1];
  expect(last?.metrics.visited).toBe(trace.visitedCount);
  expect(last?.metrics.pathCost).toBe(trace.cost);
  expect(last?.metrics.pathLength).toBe(trace.found ? trace.path.length - 1 : 0);
  if (!trace.found) {
    expect(trace.path).toEqual([]);
    expect(trace.cost).toBe(0);
    return;
  }
  expect(trace.path[0]).toEqual(grid.start);
  expect(trace.path[trace.path.length - 1]).toEqual(grid.target);
  assertAdjacent(trace.path);
  for (const cell of trace.path) {
    if (cell.row === grid.start.row && cell.col === grid.start.col) continue;
    if (cell.row === grid.target.row && cell.col === grid.target.col) continue;
    expect(grid.cells[cell.row][cell.col]).not.toBe('wall');
  }
  expect(trace.cost).toBe(pathCost(grid, trace.path));
}

/** Independent Dijkstra: scan for the minimum unsettled distance instead of using a heap. */
function scanCheapest(grid: GridModel): number | null {
  const dist = new Map<string, number>([[keyOf(grid.start), 0]]);
  const finalized = new Set<string>();
  const target = keyOf(grid.target);
  for (;;) {
    let best: string | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const [key, cost] of dist) {
      if (finalized.has(key) || cost >= bestDist) continue;
      best = key;
      bestDist = cost;
    }
    if (best === null) return null;
    if (best === target) return bestDist;
    finalized.add(best);
    const [row, col] = best.split(':').map(Number);
    for (const next of neighbors(grid, { row, col })) {
      const key = keyOf(next);
      if (finalized.has(key)) continue;
      const alt = bestDist + entryCost(grid, next);
      if (alt < (dist.get(key) ?? Number.POSITIVE_INFINITY)) dist.set(key, alt);
    }
  }
}

function scanHops(grid: GridModel): number | null {
  const target = keyOf(grid.target);
  const queue: { coord: Coord; hops: number }[] = [{ coord: grid.start, hops: 0 }];
  const seen = new Set<string>([keyOf(grid.start)]);
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (keyOf(current.coord) === target) return current.hops;
    for (const next of neighbors(grid, current.coord)) {
      const key = keyOf(next);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ coord: next, hops: current.hops + 1 });
    }
  }
  return null;
}

function weightCorridor(): GridModel {
  let grid = createGrid(3, 5, { row: 1, col: 0 }, { row: 1, col: 4 });
  for (const col of [1, 2, 3]) grid = paint(grid, { row: 1, col }, 'weight');
  return grid;
}

describe('MinHeap', () => {
  it('pops the smallest f, breaking ties by h then g', () => {
    const heap = new MinHeap();
    const coord = { row: 0, col: 0 };
    heap.push({ key: 'a', g: 3, h: 1, f: 4, coord });
    heap.push({ key: 'b', g: 1, h: 0, f: 2, coord });
    heap.push({ key: 'c', g: 2, h: 2, f: 4, coord });
    heap.push({ key: 'd', g: 0, h: 4, f: 4, coord });
    expect(heap.pop()?.key).toBe('b');
    expect(heap.pop()?.key).toBe('a');
    expect(heap.pop()?.key).toBe('c');
    expect(heap.pop()?.key).toBe('d');
    expect(heap.pop()).toBeUndefined();
  });
});

describe('pathfinding algorithms', () => {
  const runners = {
    bfs: breadthFirstSearch,
    dfs: depthFirstSearch,
    dijkstra,
    astar: aStar,
  } as const;

  it('finds the manhattan path on an open grid and treats start == target as a trivial path', () => {
    const open = createGrid(6, 8, { row: 1, col: 1 }, { row: 4, col: 6 });
    const bfs = breadthFirstSearch(open);
    assertTrace(bfs, open, 'bfs');
    expect(hops(bfs)).toBe(3 + 5);
    expect(bfs.cost).toBe(8);
    expect(dijkstra(open).cost).toBe(8);
    expect(aStar(open).cost).toBe(8);
    expect(aStar(open).visitedCount).toBeLessThanOrEqual(dijkstra(open).visitedCount);

    const same = createGrid(3, 3, { row: 1, col: 1 }, { row: 1, col: 1 });
    for (const [id, run] of Object.entries(runners)) {
      const trace = run(same);
      assertTrace(trace, same, id as PathAlgorithmId);
      expect(trace.found).toBe(true);
      expect(trace.path).toEqual([{ row: 1, col: 1 }]);
      expect(trace.cost).toBe(0);
    }
  });

  it('shows why weights change Dijkstra and A* but not BFS', () => {
    const grid = weightCorridor();
    const bfs = breadthFirstSearch(grid);
    const byCost = dijkstra(grid);
    const guided = aStar(grid);
    assertTrace(bfs, grid, 'bfs');
    assertTrace(byCost, grid, 'dijkstra');
    assertTrace(guided, grid, 'astar');

    expect(bfs.path).toEqual([
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
    ]);
    expect(hops(bfs)).toBe(4);
    expect(bfs.cost).toBe(TERRAIN_WEIGHT * 3 + 1);
    expect(byCost.cost).toBe(6);
    expect(guided.cost).toBe(6);
    expect(hops(byCost)).toBeGreaterThan(hops(bfs));
    expect(byCost.path.every((cell, index) => index === 0 || entryCost(grid, cell) === 1)).toBe(
      true,
    );
  });

  it('reports an unreachable target instead of inventing a path', () => {
    let grid = createGrid(1, 3, { row: 0, col: 0 }, { row: 0, col: 2 });
    grid = paint(grid, { row: 0, col: 1 }, 'wall');
    for (const [id, run] of Object.entries(runners)) {
      const trace = run(grid);
      assertTrace(trace, grid, id as PathAlgorithmId);
      expect(trace.found).toBe(false);
      expect(trace.visitedCount).toBeGreaterThan(0);
    }
    expect(isReachable(grid)).toBe(false);
  });

  it('DFS can return a longer route than BFS on the same open grid', () => {
    const grid = createGrid(3, 3, { row: 1, col: 0 }, { row: 1, col: 2 });
    const bfs = breadthFirstSearch(grid);
    const dfs = depthFirstSearch(grid);
    expect(hops(bfs)).toBe(2);
    expect(dfs.path).toEqual([
      { row: 1, col: 0 },
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
      { row: 1, col: 2 },
    ]);
    expect(hops(dfs)).toBe(4);
    expect(dfs.cost).toBeGreaterThan(bfs.cost);
  });

  it('matches an independent shortest-path implementation on random small grids', () => {
    const rng = mulberry32(21);
    for (let trial = 0; trial < 12; trial += 1) {
      let grid = createGrid(4, 5, { row: 0, col: 0 }, { row: 3, col: 4 });
      for (let row = 0; row < grid.rows; row += 1) {
        for (let col = 0; col < grid.cols; col += 1) {
          const roll = rng();
          if (roll < 0.18) grid = paint(grid, { row, col }, 'wall');
          else if (roll < 0.4) grid = paint(grid, { row, col }, 'weight');
        }
      }
      const cheapest = scanCheapest(grid);
      const fewestHops = scanHops(grid);
      const bfs = breadthFirstSearch(grid);
      const byCost = dijkstra(grid);
      const guided = aStar(grid);
      const deep = depthFirstSearch(grid);
      expect(bfs.found).toBe(fewestHops !== null);
      expect(byCost.found).toBe(cheapest !== null);
      expect(guided.found).toBe(cheapest !== null);
      expect(deep.found).toBe(cheapest !== null);
      if (fewestHops !== null) expect(hops(bfs)).toBe(fewestHops);
      if (cheapest !== null) {
        expect(byCost.cost).toBe(cheapest);
        expect(guided.cost).toBe(cheapest);
        expect(deep.cost).toBeGreaterThanOrEqual(cheapest);
        expect(hops(deep)).toBeGreaterThanOrEqual(fewestHops ?? 0);
      }
      const before = structuredClone(grid);
      runPath('astar', grid);
      expect(grid).toEqual(before);
    }
  });

  it('keeps snapshot arrays from aliasing each other', () => {
    const trace = breadthFirstSearch(createGrid(4, 4, { row: 0, col: 0 }, { row: 3, col: 3 }));
    const frontier = trace.steps[0]?.snapshot.frontier as Coord[];
    frontier.push({ row: 9, col: 9 });
    expect(trace.steps[1]?.snapshot.frontier.some((cell) => cell.row === 9)).toBe(false);
  });
});

describe('grid editing and presets', () => {
  it('refuses to wall an endpoint and will not stack start on the target', () => {
    const grid = createGrid(5, 5);
    expect(paint(grid, grid.start, 'wall')).toBe(grid);
    expect(paint(grid, grid.target, 'weight')).toBe(grid);
    const blocked = moveEndpoint(grid, 'start', grid.target);
    expect(blocked.start).toEqual(grid.start);
    const moved = moveEndpoint(grid, 'target', { row: 0, col: 0 });
    expect(moved.target).toEqual({ row: 0, col: 0 });
    expect(moved.cells[0][0]).toBe('empty');
    expect(
      clearGrid(paint(moved, { row: 1, col: 1 }, 'wall'))
        .cells.flat()
        .every((cell) => cell === 'empty'),
    ).toBe(true);
  });

  it('builds solvable presets', () => {
    const grid = createGrid(12, 16);
    for (let seed = 1; seed <= 8; seed += 1) {
      const rng = mulberry32(seed);
      const maze = recursiveDivision(grid, rng);
      expect(maze.cells[maze.start.row][maze.start.col]).not.toBe('wall');
      expect(maze.cells[maze.target.row][maze.target.col]).not.toBe('wall');
      expect(isReachable(maze)).toBe(true);
      expect(breadthFirstSearch(maze).found).toBe(true);

      const walls = randomWalls(grid, mulberry32(seed + 40));
      expect(isReachable(walls)).toBe(true);

      const terrain = weightedTerrain(grid, mulberry32(seed + 80));
      const bfs = breadthFirstSearch(terrain);
      const cheap = dijkstra(terrain);
      expect(bfs.found).toBe(true);
      expect(cheap.cost).toBeLessThanOrEqual(bfs.cost);
      expect(aStar(terrain).cost).toBe(cheap.cost);
    }
  });
});
