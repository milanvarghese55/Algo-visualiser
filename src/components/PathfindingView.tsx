import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { mulberry32 } from '../lib/rng';
import {
  PATH_ALGORITHMS,
  TERRAIN_WEIGHT,
  clearGrid,
  createGrid,
  keyOf,
  moveEndpoint,
  paint,
  pathMeta,
  randomWalls,
  recursiveDivision,
  runPath,
  sameCoord,
  weightedTerrain,
  type Coord,
  type GridModel,
  type PaintTool,
  type PathAlgorithmId,
  type PathTrace,
} from '../algorithms/pathfinding';
import { Stage } from './Stage';

const TOOLS: { id: PaintTool; label: string }[] = [
  { id: 'wall', label: 'Draw walls' },
  { id: 'erase', label: 'Erase' },
  { id: 'weight', label: 'Weight' },
];

function coordFromPointer(event: ReactPointerEvent<HTMLDivElement>, grid: GridModel): Coord | null {
  const board = event.currentTarget;
  const rect = board.getBoundingClientRect();
  const styles = window.getComputedStyle(board);
  const cell = Number.parseFloat(styles.getPropertyValue('--cell')) || 22;
  const gap = Number.parseFloat(styles.getPropertyValue('--gap')) || 2;
  const col = Math.floor((event.clientX - rect.left) / (cell + gap));
  const row = Math.floor((event.clientY - rect.top) / (cell + gap));
  if (row < 0 || col < 0 || row >= grid.rows || col >= grid.cols) return null;
  return { row, col };
}

export function PathfindingView({ active }: { active: boolean }) {
  const [grid, setGrid] = useState(() => createGrid(15, 25));
  const [tool, setTool] = useState<PaintTool>('wall');
  const [algorithm, setAlgorithm] = useState<PathAlgorithmId>('astar');
  const [trace, setTrace] = useState<PathTrace | null>(null);
  const [speed, setSpeed] = useState(58);
  const [runId, setRunId] = useState(0);
  const [draftStart, setDraftStart] = useState<Coord | null>(null);
  const [draftTarget, setDraftTarget] = useState<Coord | null>(null);
  const gridRef = useRef(grid);
  const drag = useRef<PaintTool | 'start' | 'target' | null>(null);
  const draftStartRef = useRef<Coord | null>(null);
  const draftTargetRef = useRef<Coord | null>(null);
  gridRef.current = grid;
  const meta = pathMeta(algorithm);
  const displayStart = draftStart ?? grid.start;
  const displayTarget = draftTarget ?? grid.target;

  function visualize(id: PathAlgorithmId = algorithm, source: GridModel = gridRef.current) {
    setAlgorithm(id);
    setTrace(runPath(id, source));
    setRunId((current) => current + 1);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const coord = coordFromPointer(event, gridRef.current);
    if (!coord) return;
    if (sameCoord(coord, gridRef.current.start)) {
      drag.current = 'start';
      return;
    }
    if (sameCoord(coord, gridRef.current.target)) {
      drag.current = 'target';
      return;
    }
    drag.current = tool;
    setGrid((current) => paint(current, coord, tool));
    setTrace(null);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const mode = drag.current;
    if (!mode) return;
    const coord = coordFromPointer(event, gridRef.current);
    if (!coord) return;
    if (mode === 'start') {
      if (sameCoord(coord, gridRef.current.target)) return;
      draftStartRef.current = coord;
      setDraftStart(coord);
      return;
    }
    if (mode === 'target') {
      if (sameCoord(coord, gridRef.current.start)) return;
      draftTargetRef.current = coord;
      setDraftTarget(coord);
      return;
    }
    setGrid((current) => paint(current, coord, mode));
    setTrace(null);
  }

  function onPointerUp() {
    const mode = drag.current;
    drag.current = null;
    if (mode === 'start' && draftStartRef.current) {
      const next = draftStartRef.current;
      draftStartRef.current = null;
      setDraftStart(null);
      setGrid((current) => moveEndpoint(current, 'start', next));
      setTrace(null);
    } else if (mode === 'target' && draftTargetRef.current) {
      const next = draftTargetRef.current;
      draftTargetRef.current = null;
      setDraftTarget(null);
      setGrid((current) => moveEndpoint(current, 'target', next));
      setTrace(null);
    }
  }

  function applyPreset(kind: 'random' | 'maze' | 'weight' | 'clear') {
    const rng = mulberry32((Date.now() + Math.floor(Math.random() * 1000)) >>> 0);
    setGrid((current) => {
      if (kind === 'clear') return clearGrid(current);
      if (kind === 'random') return randomWalls(current, rng);
      if (kind === 'maze') return recursiveDivision(current, rng);
      return weightedTerrain(current, rng);
    });
    setTrace(null);
  }

  const steps = trace?.steps ?? [];
  const toolbar = (
    <>
      <div className="segment" role="group" aria-label="Pathfinding algorithm">
        {PATH_ALGORITHMS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === algorithm}
            onClick={() => {
              if (trace) visualize(item.id);
              else setAlgorithm(item.id);
            }}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="toolbar-row">
        <div className="segment" role="group" aria-label="Grid tool">
          {TOOLS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === tool}
              onClick={() => setTool(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button type="button" className="primary" onClick={() => visualize()}>
          Visualize
        </button>
        <button type="button" onClick={() => setTrace(null)}>
          Clear path
        </button>
        <button type="button" onClick={() => applyPreset('clear')}>
          Reset grid
        </button>
      </div>
      <div className="toolbar-row">
        <button type="button" onClick={() => applyPreset('random')}>
          Random walls
        </button>
        <button type="button" onClick={() => applyPreset('maze')}>
          Recursive division
        </button>
        <button type="button" onClick={() => applyPreset('weight')}>
          Weighted terrain
        </button>
      </div>
      <p className="hint">
        {meta.blurb} Drag S and T to move them. Weighted cells cost {TERRAIN_WEIGHT}; open cells
        cost 1. BFS counts hops and ignores that cost.
      </p>
    </>
  );

  return (
    <Stage
      active={active}
      traceKey={trace ? `${algorithm}:${runId}` : 'idle'}
      steps={steps}
      speed={speed}
      onSpeed={setSpeed}
      autoplay={trace !== null}
      toolbar={toolbar}
      code={meta.code}
      complexity={meta.complexity}
      testId="path-grid"
      idle={{
        narration: 'Draw a maze, then visualize. The grid stays editable until you run.',
        line: 0,
        metrics: [
          { label: 'Visited', value: '0' },
          { label: 'Path length', value: '—' },
          { label: 'Path cost', value: '—' },
        ],
        canvas: (
          <GridBoard
            grid={grid}
            start={displayStart}
            target={displayTarget}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          />
        ),
        legend: <PathLegend />,
      }}
      select={(step) => ({
        narration: step.description,
        line: step.line,
        tone: step.snapshot.phase === 'done' && step.snapshot.path.length === 0 ? 'warn' : 'calm',
        metrics: [
          { label: 'Visited', value: String(step.metrics.visited) },
          {
            label: 'Path length',
            value: step.snapshot.phase === 'search' ? '—' : String(step.metrics.pathLength),
          },
          {
            label: 'Path cost',
            value: step.snapshot.phase === 'search' ? '—' : String(step.metrics.pathCost),
          },
        ],
        canvas: (
          <GridBoard
            grid={grid}
            start={displayStart}
            target={displayTarget}
            current={step.snapshot.current}
            frontier={step.snapshot.frontier}
            visited={step.snapshot.visited}
            path={step.snapshot.path}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          />
        ),
        legend: <PathLegend />,
      })}
    />
  );
}

function PathLegend() {
  const items = [
    ['start', 'Start'],
    ['target', 'Target'],
    ['wall', 'Wall'],
    ['weight', 'Weight'],
    ['frontier', 'Frontier'],
    ['visited', 'Visited'],
    ['path', 'Path'],
  ];
  return (
    <ul className="legend">
      {items.map(([role, label]) => (
        <li key={role}>
          <i className={`swatch ${role}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}

function GridBoard({
  grid,
  start,
  target,
  current = null,
  frontier = [],
  visited = [],
  path = [],
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: {
  grid: GridModel;
  start: Coord;
  target: Coord;
  current?: Coord | null;
  frontier?: readonly Coord[];
  visited?: readonly Coord[];
  path?: readonly Coord[];
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
}) {
  const frontierKeys = new Set(frontier.map(keyOf));
  const visitedKeys = new Set(visited.map(keyOf));
  const pathKeys = new Set(path.map(keyOf));
  const currentKey = current ? keyOf(current) : null;
  return (
    <div className="board-scroll">
      <div
        className="board"
        style={{ ['--cols' as string]: grid.cols }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {grid.cells.map((row, rowIndex) =>
          row.map((kind, colIndex) => {
            const coord = { row: rowIndex, col: colIndex };
            const key = keyOf(coord);
            const isStart = sameCoord(coord, start);
            const isTarget = sameCoord(coord, target);
            const onPath = pathKeys.has(key);
            let role = 'empty';
            if (isStart) role = 'start';
            else if (isTarget) role = 'target';
            else if (kind === 'wall') role = 'wall';
            else if (onPath) role = 'path';
            else if (currentKey === key) role = 'current';
            else if (frontierKeys.has(key)) role = 'frontier';
            else if (visitedKeys.has(key)) role = 'visited';
            else if (kind === 'weight') role = 'weight';
            const label = isStart
              ? 'S'
              : isTarget
                ? 'T'
                : role === 'weight'
                  ? String(TERRAIN_WEIGHT)
                  : '';
            return (
              <div
                key={key}
                className={`cell ${role}${onPath && (isStart || isTarget) ? ' on-path' : ''}`}
              >
                {label}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
