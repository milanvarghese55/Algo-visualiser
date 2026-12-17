import { useMemo, useState } from 'react';
import { mulberry32 } from '../lib/rng';
import {
  SORT_ALGORITHMS,
  generateArray,
  runSort,
  sortMeta,
  type BarRole,
  type Distribution,
  type SortAlgorithmId,
} from '../algorithms/sorting';
import { Stage } from './Stage';

const DISTRIBUTIONS: { id: Distribution; label: string }[] = [
  { id: 'random', label: 'Random' },
  { id: 'nearly', label: 'Nearly sorted' },
  { id: 'reversed', label: 'Reversed' },
  { id: 'few', label: 'Few unique' },
];

const LEGEND: { role: BarRole; label: string }[] = [
  { role: 'compare', label: 'Compare' },
  { role: 'swap', label: 'Swap' },
  { role: 'write', label: 'Write' },
  { role: 'pivot', label: 'Pivot / key' },
  { role: 'range', label: 'Active range' },
  { role: 'sorted', label: 'Final spot' },
];

function Bars({ values, roles }: { values: readonly number[]; roles: readonly BarRole[] }) {
  const min = values.length === 0 ? 0 : Math.min(...values);
  const max = values.length === 0 ? 1 : Math.max(...values);
  const span = Math.max(1, max - min);
  const showLabels = values.length > 0 && values.length <= 36;
  return (
    <div className="bars" role="img" aria-label="Array being sorted">
      {values.map((value, index) => (
        <div className="bar-slot" key={index}>
          {showLabels ? <span className="bar-label">{value}</span> : null}
          <div className="bar-track">
            <div
              className={`bar ${roles[index] ?? 'idle'}`}
              style={{ height: `${8 + ((value - min) / span) * 92}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SortingView({ active }: { active: boolean }) {
  const [algorithm, setAlgorithm] = useState<SortAlgorithmId>('merge');
  const [distribution, setDistribution] = useState<Distribution>('random');
  const [size, setSize] = useState(32);
  const [seed, setSeed] = useState(7);
  const [speed, setSpeed] = useState(48);
  const meta = sortMeta(algorithm);
  const values = useMemo(
    () => generateArray(size, distribution, mulberry32(seed)),
    [size, distribution, seed],
  );
  const trace = useMemo(() => runSort(algorithm, values), [algorithm, values]);
  const traceKey = `${algorithm}:${distribution}:${seed}:${values.join(',')}`;

  const toolbar = (
    <>
      <div className="segment" role="group" aria-label="Sorting algorithm">
        {SORT_ALGORITHMS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === algorithm}
            onClick={() => setAlgorithm(item.id)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="segment" role="group" aria-label="Input distribution">
        {DISTRIBUTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === distribution}
            onClick={() => setDistribution(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="toolbar-row">
        <label className="slider-field grow">
          <span>
            Array size <strong>{size}</strong>
          </span>
          <input
            type="range"
            min={8}
            max={64}
            value={size}
            onChange={(event) => setSize(Number(event.target.value))}
          />
        </label>
        <button type="button" onClick={() => setSeed((current) => current + 1)}>
          Randomize
        </button>
      </div>
      <p className="hint">
        {meta.blurb} This trace has {trace.steps.length.toLocaleString()} steps.
      </p>
    </>
  );

  return (
    <Stage
      active={active}
      traceKey={traceKey}
      steps={trace.steps}
      speed={speed}
      onSpeed={setSpeed}
      autoplay={false}
      toolbar={toolbar}
      code={meta.code}
      complexity={meta.complexity}
      testId="sorting-canvas"
      idle={{
        narration: 'Press play to trace the algorithm.',
        line: 0,
        metrics: [],
        canvas: null,
      }}
      select={(step) => ({
        narration: step.description,
        line: step.line,
        metrics: [
          { label: 'Comparisons', value: String(step.metrics.comparisons) },
          { label: 'Swaps / writes', value: String(step.metrics.writes) },
        ],
        canvas: <Bars values={step.snapshot.values} roles={step.snapshot.roles} />,
        legend: (
          <ul className="legend">
            {LEGEND.map((item) => (
              <li key={item.role}>
                <i className={`swatch ${item.role}`} />
                {item.label}
              </li>
            ))}
          </ul>
        ),
      })}
    />
  );
}
