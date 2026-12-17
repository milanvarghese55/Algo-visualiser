import type { AlgorithmMeta, PathAlgorithmId } from './types';

export const BFS_CODE = [
  'queue ← [start]; discovered ← {start}',
  'while queue is not empty',
  '  current ← dequeue()',
  '  if current is the target, reconstruct the path',
  '  for each open neighbor of current',
  '    if neighbor is undiscovered',
  '      parent[neighbor] ← current; enqueue neighbor',
  'target was never reached: unreachable',
] as const;

export const BfsLine = {
  init: 1,
  loop: 2,
  dequeue: 3,
  found: 4,
  scan: 5,
  discover: 6,
  enqueue: 7,
  missing: 8,
} as const;

export const DFS_CODE = [
  'stack ← [start]',
  'while stack is not empty',
  '  current ← pop()',
  '  if current was already expanded, skip',
  '  mark current expanded',
  '  if current is the target, reconstruct the path',
  '  for each open neighbor',
  '    if neighbor is undiscovered, set parent and push',
  'target was never reached: unreachable',
] as const;

export const DfsLine = {
  init: 1,
  loop: 2,
  pop: 3,
  expand: 5,
  found: 6,
  scan: 7,
  push: 8,
  missing: 9,
} as const;

export const DIJKSTRA_CODE = [
  'dist[start] ← 0; heap.push(start)',
  'while heap is not empty',
  '  current ← pop minimum dist',
  '  if current is stale or already finalized, skip',
  '  finalize current',
  '  if current is the target, reconstruct the path',
  '  for each open neighbor',
  '    alt ← dist[current] + weight(neighbor)',
  '    if alt < dist[neighbor], relax and push',
  'target was never reached: unreachable',
] as const;

export const DijkstraLine = {
  init: 1,
  loop: 2,
  pop: 3,
  finalize: 5,
  found: 6,
  scan: 7,
  relax: 9,
  missing: 10,
} as const;

export const ASTAR_CODE = [
  'g[start] ← 0; push start with f = g + h',
  'while heap is not empty',
  '  current ← pop the smallest f',
  '  if current is stale or already finalized, skip',
  '  finalize current',
  '  if current is the target, reconstruct the path',
  '  for each open neighbor',
  '    tentative ← g[current] + weight(neighbor)',
  '    if tentative < g[neighbor], update g and parent',
  '    push neighbor with f = tentative + h(neighbor)',
  'h(n) ← Manhattan(n, target) × min step cost',
  'target was never reached: unreachable',
] as const;

export const AstarLine = {
  init: 1,
  loop: 2,
  pop: 3,
  finalize: 5,
  found: 6,
  scan: 7,
  relax: 9,
  push: 10,
  heuristic: 11,
  missing: 12,
} as const;

export const PATH_ALGORITHMS: readonly AlgorithmMeta[] = [
  {
    id: 'bfs',
    name: 'Breadth-First Search',
    blurb: 'Expand layer by layer. On an unweighted grid this is a shortest path.',
    code: BFS_CODE,
    complexity: {
      best: 'O(V + E)',
      average: 'O(V + E)',
      worst: 'O(V + E)',
      space: 'O(V)',
      trait: 'Shortest hops',
      summary:
        'Every edge is treated as cost 1, so terrain weights are ignored. The first time the target is dequeued, the hop count is minimal.',
    },
  },
  {
    id: 'dfs',
    name: 'Depth-First Search',
    blurb: 'Dive as deep as possible before backtracking. The path is not shortest.',
    code: DFS_CODE,
    complexity: {
      best: 'O(V + E)',
      average: 'O(V + E)',
      worst: 'O(V + E)',
      space: 'O(V)',
      trait: 'Any path',
      summary:
        'The stack explores one branch to the end. DFS can reach the target, but nothing about the stack order makes that route short or cheap.',
    },
  },
  {
    id: 'dijkstra',
    name: "Dijkstra's Algorithm",
    blurb: 'Settle the closest unsettled cell, then relax its neighbors.',
    code: DIJKSTRA_CODE,
    complexity: {
      best: 'O((V + E) log V)',
      average: 'O((V + E) log V)',
      worst: 'O((V + E) log V)',
      space: 'O(V)',
      trait: 'Cheapest path',
      summary:
        'A binary heap picks the next cell. Weights must be non-negative. Stepping onto terrain costs 8; an ordinary cell costs 1.',
    },
  },
  {
    id: 'astar',
    name: 'A* Search',
    blurb: 'Dijkstra guided by Manhattan distance. The heuristic never overestimates.',
    code: ASTAR_CODE,
    complexity: {
      best: 'O((V + E) log V)',
      average: 'O((V + E) log V)',
      worst: 'O((V + E) log V)',
      space: 'O(V)',
      trait: 'Cheapest, fewer visits',
      summary:
        'f = g + h, and h is Manhattan distance times the minimum step cost (1). That heuristic is admissible and consistent on this 4-connected grid, so the path is optimal.',
    },
  },
];

export function pathMeta(id: PathAlgorithmId): AlgorithmMeta {
  const meta = PATH_ALGORITHMS.find((algorithm) => algorithm.id === id);
  if (!meta) throw new Error(`Unknown path algorithm: ${id}`);
  return meta;
}
