import type { ReactNode } from 'react';
import { usePlayback, useTransportKeys } from '../hooks/usePlayback';

export interface Metric {
  label: string;
  value: string;
}

export interface ComplexityView {
  best: string;
  average: string;
  worst: string;
  space: string;
  trait: string;
  summary: string;
}

export interface StageFrame {
  narration: string;
  line: number;
  tone?: 'calm' | 'warn';
  metrics: Metric[];
  canvas: ReactNode;
  legend?: ReactNode;
}

interface StageProps<T> {
  active: boolean;
  traceKey: string;
  steps: readonly T[];
  speed: number;
  onSpeed: (speed: number) => void;
  autoplay: boolean;
  toolbar: ReactNode;
  code: readonly string[];
  complexity: ComplexityView;
  testId: string;
  idle: StageFrame;
  select: (step: T, index: number) => StageFrame;
}

export function Stage<T>({
  active,
  traceKey,
  steps,
  speed,
  onSpeed,
  autoplay,
  toolbar,
  code,
  complexity,
  testId,
  idle,
  select,
}: StageProps<T>) {
  const playback = usePlayback(traceKey, steps.length, speed, autoplay, active);
  useTransportKeys(active, playback.toggle, playback.back, playback.forward);
  const frame = steps.length === 0 ? idle : select(steps[playback.index], playback.index);
  const stepLabel = steps.length === 0 ? '0 / 0' : `${playback.index + 1} / ${steps.length}`;

  return (
    <div className="workspace">
      <section className="stage">
        <div className="stage-toolbar">{toolbar}</div>
        <div className="canvas" data-testid={testId}>
          <p className={frame.tone === 'warn' ? 'narration warn' : 'narration'} aria-live="polite">
            {frame.narration}
          </p>
          {frame.canvas}
          {frame.legend}
        </div>
        <div className="playback">
          <div className="playback-buttons">
            <button
              type="button"
              onClick={playback.back}
              disabled={playback.index === 0 || steps.length === 0}
            >
              Step back
            </button>
            <button
              type="button"
              className="primary"
              onClick={playback.toggle}
              disabled={steps.length <= 1}
              aria-pressed={playback.isPlaying}
            >
              {playback.isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={playback.forward}
              disabled={steps.length === 0 || playback.index >= steps.length - 1}
            >
              Step forward
            </button>
          </div>
          <label className="scrub">
            <span>
              Step {stepLabel}
              <small>Space, ← →</small>
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(0, steps.length - 1)}
              value={steps.length === 0 ? 0 : playback.index}
              disabled={steps.length <= 1}
              onChange={(event) => playback.scrub(Number(event.target.value))}
              aria-label="Trace position"
            />
          </label>
          <label className="slider-field">
            <span>
              Speed <strong>{playback.speedMs} ms</strong>
            </span>
            <input
              type="range"
              min={1}
              max={100}
              value={speed}
              onChange={(event) => onSpeed(Number(event.target.value))}
              aria-label="Playback speed"
            />
          </label>
        </div>
      </section>
      <aside className="side">
        <section className="card metrics">
          <h2>This step</h2>
          <dl>
            {frame.metrics.map((metric) => (
              <div key={metric.label}>
                <dt>{metric.label}</dt>
                <dd>{metric.value}</dd>
              </div>
            ))}
            <div>
              <dt>Step</dt>
              <dd>{stepLabel}</dd>
            </div>
          </dl>
        </section>
        <section className="card">
          <h2>Pseudocode</h2>
          <ol className="code">
            {code.map((text, lineIndex) => (
              <li
                key={`${lineIndex}-${text}`}
                className={frame.line === lineIndex + 1 ? 'active' : ''}
              >
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="card">
          <h2>Complexity</h2>
          <dl className="complexity">
            <div>
              <dt>Best</dt>
              <dd>{complexity.best}</dd>
            </div>
            <div>
              <dt>Average</dt>
              <dd>{complexity.average}</dd>
            </div>
            <div>
              <dt>Worst</dt>
              <dd>{complexity.worst}</dd>
            </div>
            <div>
              <dt>Space</dt>
              <dd>{complexity.space}</dd>
            </div>
          </dl>
          <p className="trait">{complexity.trait}</p>
          <p className="summary">{complexity.summary}</p>
        </section>
      </aside>
    </div>
  );
}
