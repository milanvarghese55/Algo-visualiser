import { inBounds, isReachable, keyOf, paint, sameCoord } from './grid';
import type { CellKind, Coord, GridModel } from './types';

const DIRECTIONS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

function emptyCopy(grid: GridModel): CellKind[][] {
  return Array.from({ length: grid.rows }, () =>
    Array.from({ length: grid.cols }, () => 'empty' as CellKind),
  );
}

function fromCells(grid: GridModel, cells: CellKind[][]): GridModel {
  return { ...grid, cells };
}

export function randomWalls(grid: GridModel, rng: () => number, probability = 0.3): GridModel {
  let next = fromCells(grid, emptyCopy(grid));
  const candidates: Coord[] = [];
  for (let row = 0; row < grid.rows; row += 1) {
    for (let col = 0; col < grid.cols; col += 1) {
      const coord = { row, col };
      if (sameCoord(coord, grid.start) || sameCoord(coord, grid.target)) continue;
      candidates.push(coord);
      if (rng() < probability) next = paint(next, coord, 'wall');
    }
  }

  let guard = 0;
  while (!isReachable(next) && guard < candidates.length + 1) {
    const walls = candidates.filter((coord) => next.cells[coord.row][coord.col] === 'wall');
    if (walls.length === 0) break;
    const pick = walls[Math.floor(rng() * walls.length)];
    next = paint(next, pick, 'erase');
    guard += 1;
  }
  return next;
}

function reachableOpens(grid: GridModel): Set<string> {
  const seen = new Set<string>([keyOf(grid.start)]);
  const queue: Coord[] = [grid.start];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    for (const [dRow, dCol] of DIRECTIONS) {
      const next = { row: current.row + dRow, col: current.col + dCol };
      if (!inBounds(grid, next) || grid.cells[next.row][next.col] === 'wall') continue;
      const key = keyOf(next);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return seen;
}

/** Open one wall that touches both the explored region and some other open cell. */
function connect(grid: GridModel): GridModel {
  let next = grid;
  const limit = grid.rows * grid.cols;
  for (let guard = 0; guard < limit && !isReachable(next); guard += 1) {
    const reachable = reachableOpens(next);
    let door: Coord | null = null;
    for (let row = 0; row < next.rows && door === null; row += 1) {
      for (let col = 0; col < next.cols; col += 1) {
        if (next.cells[row][col] !== 'wall') continue;
        let touchesReachable = false;
        let touchesOther = false;
        for (const [dRow, dCol] of DIRECTIONS) {
          const neighbor = { row: row + dRow, col: col + dCol };
          if (!inBounds(next, neighbor) || next.cells[neighbor.row][neighbor.col] === 'wall')
            continue;
          if (reachable.has(keyOf(neighbor))) touchesReachable = true;
          else touchesOther = true;
        }
        if (touchesReachable && touchesOther) {
          door = { row, col };
          break;
        }
      }
    }
    if (door === null) break;
    next = paint(next, door, 'erase');
  }
  return next;
}

/**
 * Recursive division on a passage lattice: walls lie on odd rows or odd columns,
 * and every wall keeps a gap on the even passage grid. Chambers therefore stay
 * connected. A final pass opens a door if an endpoint was sitting on a wall line.
 */
export function recursiveDivision(grid: GridModel, rng: () => number): GridModel {
  const cells = emptyCopy(grid);

  const carve = (row: number, col: number): void => {
    if (row < 0 || col < 0 || row >= grid.rows || col >= grid.cols) return;
    if (sameCoord({ row, col }, grid.start) || sameCoord({ row, col }, grid.target)) return;
    cells[row][col] = 'wall';
  };

  const split = (rowStart: number, colStart: number, rowEnd: number, colEnd: number): void => {
    if (rowStart > rowEnd || colStart > colEnd) return;
    const canHorizontal = rowEnd - rowStart >= 2;
    const canVertical = colEnd - colStart >= 2;
    if (!canHorizontal && !canVertical) return;

    const horizontal =
      canHorizontal && canVertical
        ? rowEnd - rowStart === colEnd - colStart
          ? rng() < 0.5
          : rowEnd - rowStart > colEnd - colStart
        : canHorizontal;

    if (horizontal) {
      const rows: number[] = [];
      for (let row = rowStart + 1; row <= rowEnd - 1; row += 2) rows.push(row);
      const gaps: number[] = [];
      for (let col = colStart; col <= colEnd; col += 2) gaps.push(col);
      if (rows.length === 0 || gaps.length === 0) return;
      const wallRow = rows[Math.floor(rng() * rows.length)];
      const gapCol = gaps[Math.floor(rng() * gaps.length)];
      for (let col = colStart; col <= colEnd; col += 1) {
        if (col !== gapCol) carve(wallRow, col);
      }
      split(rowStart, colStart, wallRow - 1, colEnd);
      split(wallRow + 1, colStart, rowEnd, colEnd);
      return;
    }

    const cols: number[] = [];
    for (let col = colStart + 1; col <= colEnd - 1; col += 2) cols.push(col);
    const gaps: number[] = [];
    for (let row = rowStart; row <= rowEnd; row += 2) gaps.push(row);
    if (cols.length === 0 || gaps.length === 0) return;
    const wallCol = cols[Math.floor(rng() * cols.length)];
    const gapRow = gaps[Math.floor(rng() * gaps.length)];
    for (let row = rowStart; row <= rowEnd; row += 1) {
      if (row !== gapRow) carve(row, wallCol);
    }
    split(rowStart, colStart, rowEnd, wallCol - 1);
    split(rowStart, wallCol + 1, rowEnd, colEnd);
  };

  if (grid.rows >= 3 && grid.cols >= 3) split(0, 0, grid.rows - 1, grid.cols - 1);
  return connect(fromCells(grid, cells));
}

export function weightedTerrain(grid: GridModel, rng: () => number, probability = 0.34): GridModel {
  let next = fromCells(grid, emptyCopy(grid));
  for (let row = 0; row < grid.rows; row += 1) {
    for (let col = 0; col < grid.cols; col += 1) {
      const coord = { row, col };
      if (sameCoord(coord, grid.start) || sameCoord(coord, grid.target)) continue;
      if (rng() < probability) next = paint(next, coord, 'weight');
    }
  }
  return next;
}
