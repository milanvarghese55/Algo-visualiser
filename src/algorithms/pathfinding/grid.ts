import type { CellKind, Coord, GridModel } from './types';

export const DEFAULT_ROWS = 17;
export const DEFAULT_COLS = 31;
/** Cost of stepping onto a weighted terrain cell. Ordinary cells cost 1. */
export const TERRAIN_WEIGHT = 8;
/** Every legal step costs at least this much. A* multiplies Manhattan by it. */
export const MIN_STEP_COST = 1;

export function keyOf(coord: Coord): string {
  return `${coord.row}:${coord.col}`;
}

export function parseKey(key: string): Coord {
  const [row, col] = key.split(':').map(Number);
  return { row, col };
}

export function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function inBounds(grid: GridModel, coord: Coord): boolean {
  return coord.row >= 0 && coord.col >= 0 && coord.row < grid.rows && coord.col < grid.cols;
}

export function isEndpoint(grid: GridModel, coord: Coord): boolean {
  return sameCoord(coord, grid.start) || sameCoord(coord, grid.target);
}

export function createGrid(
  rows = DEFAULT_ROWS,
  cols = DEFAULT_COLS,
  start?: Coord,
  target?: Coord,
): GridModel {
  const safeRows = Math.max(1, rows);
  const safeCols = Math.max(2, cols);
  const startCoord = start ?? {
    row: Math.floor(safeRows / 2),
    col: Math.round((safeCols - 1) * 0.22),
  };
  const targetCoord = target ?? {
    row: Math.floor(safeRows / 2),
    col: Math.round((safeCols - 1) * 0.78),
  };
  const cells = Array.from({ length: safeRows }, () =>
    Array.from({ length: safeCols }, () => 'empty' as CellKind),
  );
  return { rows: safeRows, cols: safeCols, cells, start: startCoord, target: targetCoord };
}

function replaceCell(grid: GridModel, coord: Coord, kind: CellKind): GridModel {
  if (!inBounds(grid, coord) || grid.cells[coord.row][coord.col] === kind) return grid;
  const cells = grid.cells.map((row, rowIndex) =>
    rowIndex === coord.row
      ? row.map((cell, colIndex) => (colIndex === coord.col ? kind : cell))
      : row,
  );
  return { ...grid, cells };
}

export type PaintTool = 'wall' | 'erase' | 'weight';

export function paint(grid: GridModel, coord: Coord, tool: PaintTool): GridModel {
  if (!inBounds(grid, coord) || isEndpoint(grid, coord)) return grid;
  const kind: CellKind = tool === 'wall' ? 'wall' : tool === 'weight' ? 'weight' : 'empty';
  return replaceCell(grid, coord, kind);
}

export function moveEndpoint(grid: GridModel, which: 'start' | 'target', next: Coord): GridModel {
  if (!inBounds(grid, next)) return grid;
  const other = which === 'start' ? grid.target : grid.start;
  if (sameCoord(next, other) || sameCoord(next, grid[which])) return grid;
  const cleared = replaceCell(grid, next, 'empty');
  return { ...cleared, [which]: next };
}

export function clearGrid(grid: GridModel): GridModel {
  return createGrid(grid.rows, grid.cols, grid.start, grid.target);
}

export function isBlocked(grid: GridModel, coord: Coord): boolean {
  if (!inBounds(grid, coord)) return true;
  if (isEndpoint(grid, coord)) return false;
  return grid.cells[coord.row][coord.col] === 'wall';
}

export function entryCost(grid: GridModel, coord: Coord): number {
  if (grid.cells[coord.row][coord.col] === 'weight') return TERRAIN_WEIGHT;
  return MIN_STEP_COST;
}

const DIRECTIONS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

/** North, east, south, west. Diagonals are not allowed, so Manhattan matches the movement. */
export function neighbors(grid: GridModel, coord: Coord): Coord[] {
  const found: Coord[] = [];
  for (const [dRow, dCol] of DIRECTIONS) {
    const next = { row: coord.row + dRow, col: coord.col + dCol };
    if (!isBlocked(grid, next)) found.push(next);
  }
  return found;
}

export function manhattan(a: Coord, b: Coord): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

export function pathCost(grid: GridModel, path: readonly Coord[]): number {
  let cost = 0;
  for (let index = 1; index < path.length; index += 1) cost += entryCost(grid, path[index]);
  return cost;
}

export function reconstructPath(
  parent: ReadonlyMap<string, string | null>,
  target: Coord,
): Coord[] {
  const path: Coord[] = [];
  const seen = new Set<string>();
  let current: string | null = keyOf(target);
  while (current !== null) {
    if (seen.has(current)) break;
    seen.add(current);
    path.push(parseKey(current));
    const previous = parent.get(current);
    current = previous === undefined ? null : previous;
  }
  path.reverse();
  return path;
}

/** Step-free reachability test used by maze repair. The visualizers record their own traces. */
export function isReachable(grid: GridModel): boolean {
  const target = keyOf(grid.target);
  const queue: Coord[] = [grid.start];
  const seen = new Set<string>([keyOf(grid.start)]);
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (keyOf(current) === target) return true;
    for (const next of neighbors(grid, current)) {
      const key = keyOf(next);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return false;
}
