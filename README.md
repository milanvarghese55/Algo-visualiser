# Algotrace

Algotrace is an interactive algorithms and data structures visualizer. It is a portfolio project for a computer science student and a revision tool for a course like CS210: every comparison, edge relaxation, and pointer rewrite is recorded first, then played back one snapshot at a time.

## Features

- **Sorting.** Bubble sort, insertion sort, merge sort, quick sort, and heap sort. Play, pause, step forward, step backward, and scrub a timeline. Adjust speed and array size, randomize, and load Random, Nearly Sorted, Reversed, or Few Unique inputs. Bars show comparing, swapping or writing, the pivot or held key, the active range, and cells already in their final place. A live count of comparisons and swaps/writes sits next to pseudocode that highlights the active line and a Big-O card.
- **Pathfinding.** Breadth-first search, depth-first search, Dijkstra, and A* with Manhattan distance on a 4-connected grid. Click and drag to draw or erase walls, drag the start and target, and paint weighted terrain so the difference between hop count and terrain cost is obvious. Presets: random walls, a recursive-division maze, weighted terrain, and clear. Clear Path keeps the walls; Reset Grid wipes them. The frontier, closed set, and shortest path are drawn with counts for nodes visited, path length, and path cost.
- **Data structures.** Singly linked list, stack, queue, and binary search tree. Each operation is an animated trace:
  - List: insert head, insert tail, insert at index, delete value, search, reverse.
  - Stack: push, pop, peek, clear.
  - Queue: enqueue, dequeue, peek, clear.
  - BST: insert, search, delete (0, 1, and 2 children), and in-order, pre-order, post-order, and level-order traversals.

Algorithm code does not import React. Each algorithm returns a deterministic list of immutable snapshots, so rewinding cannot drift and timers cannot leak into the next trace.

## Tech stack

- Vite, React, TypeScript (strict)
- Vitest for unit tests of the pure algorithms
- ESLint and Prettier
- GitHub Actions (`.github/workflows/ci.yml`) runs lint, format check, typecheck, tests, and the production build

## Local setup

Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## Scripts

| Script                 | What it does                                           |
| ---------------------- | ------------------------------------------------------ |
| `npm run dev`          | Start the Vite dev server                              |
| `npm test`             | Run the unit tests once                                |
| `npm run lint`         | ESLint                                                 |
| `npm run format`       | Write Prettier formatting                              |
| `npm run format:check` | Fail if formatting drifts                              |
| `npm run typecheck`    | `tsc --noEmit`                                         |
| `npm run build`        | Typecheck and build the production bundle into `dist/` |
| `npm run preview`      | Serve the production build                             |

## Where the code lives

- `src/algorithms/sorting` — trace recorders and the five sorts
- `src/algorithms/pathfinding` — grid, mazes, BFS, DFS, Dijkstra, A*
- `src/algorithms/structures` — linked list, stack, queue, BST
- `src/components` — playback shell and the three views
- `src/hooks/usePlayback.ts` — the index, the timer, and keyboard stepping

`HOW_IT_WORKS.md` explains the architecture and has interview questions with concise answers.
