import { useState, type ReactNode } from 'react';
import {
  BST_OPS,
  LIST_OPS,
  QUEUE_OPS,
  STACK_OPS,
  STRUCTURES,
  bstFrom,
  clearQueue,
  clearStack,
  deleteFromList,
  deleteNode,
  dequeue,
  enqueue,
  insertAt,
  insertHead,
  insertNode,
  insertTail,
  listFrom,
  listValues,
  nodeCount,
  peekQueue,
  peekStack,
  pop,
  push,
  queueFrom,
  queueValues,
  reverseList,
  searchList,
  searchTree,
  traverse,
  type BSTState,
  type HighlightRole,
  type LLState,
  type OpStep,
  type OpTrace,
  type OperationMeta,
  type QueueState,
  type StackState,
  type StructureId,
  type Traversal,
} from '../algorithms/structures';
import { Stage, type StageFrame } from './Stage';

function readInteger(text: string): number | null {
  if (!/^-?\d+$/.test(text.trim())) return null;
  return Number(text.trim());
}

export function StructuresView({ active }: { active: boolean }) {
  const [kind, setKind] = useState<StructureId>('bst');
  const blurb = STRUCTURES.find((item) => item.id === kind)?.blurb ?? '';
  return (
    <div className="structure-shell">
      <div className="structure-switch">
        <div className="segment" role="group" aria-label="Data structure">
          {STRUCTURES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === kind}
              onClick={() => setKind(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <p className="hint">{blurb}</p>
      </div>
      {kind === 'list' ? <ListStudio active={active} /> : null}
      {kind === 'stack' ? <StackStudio active={active} /> : null}
      {kind === 'queue' ? <QueueStudio active={active} /> : null}
      {kind === 'bst' ? <TreeStudio active={active} /> : null}
    </div>
  );
}

function ListStudio({ active }: { active: boolean }) {
  const [base, setBase] = useState(() => listFrom([4, 8, 15, 16, 23]));
  const [trace, setTrace] = useState<OpTrace<LLState> | null>(null);
  const [op, setOp] = useState('insertHead');
  const [valueText, setValueText] = useState('12');
  const [indexText, setIndexText] = useState('2');
  const [speed, setSpeed] = useState(46);
  const [nonce, setNonce] = useState(0);
  const meta = LIST_OPS[op];
  const value = readInteger(valueText);
  const index = readInteger(indexText);

  function commit(id: string, next: OpTrace<LLState>) {
    setBase(next.result);
    setTrace(next);
    setOp(id);
    setNonce((current) => current + 1);
  }

  const controls = (
    <>
      <div className="toolbar-row">
        <label className="field">
          Value
          <input
            value={valueText}
            onChange={(event) => setValueText(event.target.value)}
            inputMode="numeric"
          />
        </label>
        <label className="field">
          Index
          <input
            value={indexText}
            onChange={(event) => setIndexText(event.target.value)}
            inputMode="numeric"
          />
        </label>
      </div>
      <div className="toolbar-row">
        <button
          type="button"
          disabled={value === null}
          onClick={() =>
            value !== null && commit('insertHead', insertHead(trace?.result ?? base, value))
          }
        >
          Insert head
        </button>
        <button
          type="button"
          disabled={value === null}
          onClick={() =>
            value !== null && commit('insertTail', insertTail(trace?.result ?? base, value))
          }
        >
          Insert tail
        </button>
        <button
          type="button"
          disabled={value === null || index === null}
          onClick={() =>
            value !== null &&
            index !== null &&
            commit('insertAt', insertAt(trace?.result ?? base, index, value))
          }
        >
          Insert at index
        </button>
        <button
          type="button"
          disabled={value === null}
          onClick={() =>
            value !== null && commit('deleteValue', deleteFromList(trace?.result ?? base, value))
          }
        >
          Delete value
        </button>
        <button
          type="button"
          disabled={value === null}
          onClick={() =>
            value !== null && commit('search', searchList(trace?.result ?? base, value))
          }
        >
          Search
        </button>
        <button type="button" onClick={() => commit('reverse', reverseList(trace?.result ?? base))}>
          Reverse
        </button>
        <button
          type="button"
          onClick={() => {
            setBase(listFrom([4, 8, 15, 16, 23]));
            setTrace(null);
            setNonce((current) => current + 1);
          }}
        >
          Reset demo
        </button>
      </div>
    </>
  );

  return (
    <OperationStudio
      active={active}
      trace={trace}
      op={op}
      nonce={nonce}
      speed={speed}
      onSpeed={setSpeed}
      meta={meta}
      controls={controls}
      testId="structures-canvas"
      idleNarration="The demo list is ready. Run an operation to watch the pointers move."
      idleCanvas={<LinkedListDiagram state={base} active={[]} role="idle" />}
      idleMetrics={[{ label: 'Length', value: String(listValues(base).length) }]}
      select={(step) => ({
        narration: step.description,
        line: step.line,
        tone: step.role === 'error' ? 'warn' : 'calm',
        metrics: [{ label: 'Length', value: String(listValues(step.state).length) }],
        canvas: <LinkedListDiagram state={step.state} active={step.active} role={step.role} />,
      })}
    />
  );
}

function StackStudio({ active }: { active: boolean }) {
  const [base, setBase] = useState<StackState>(() => ({ items: [2, 7, 11] }));
  const [trace, setTrace] = useState<OpTrace<StackState> | null>(null);
  const [op, setOp] = useState('push');
  const [valueText, setValueText] = useState('5');
  const [speed, setSpeed] = useState(42);
  const [nonce, setNonce] = useState(0);
  const value = readInteger(valueText);

  function commit(id: string, next: OpTrace<StackState>) {
    setBase(next.result);
    setTrace(next);
    setOp(id);
    setNonce((current) => current + 1);
  }

  const source = () => trace?.result ?? base;
  const controls = (
    <div className="toolbar-row">
      <label className="field">
        Value
        <input
          value={valueText}
          onChange={(event) => setValueText(event.target.value)}
          inputMode="numeric"
        />
      </label>
      <button
        type="button"
        disabled={value === null}
        onClick={() => value !== null && commit('push', push(source(), value))}
      >
        Push
      </button>
      <button type="button" onClick={() => commit('pop', pop(source()))}>
        Pop
      </button>
      <button type="button" onClick={() => commit('peek', peekStack(source()))}>
        Peek
      </button>
      <button type="button" onClick={() => commit('clear', clearStack(source()))}>
        Clear
      </button>
      <button
        type="button"
        onClick={() => {
          setBase({ items: [2, 7, 11] });
          setTrace(null);
          setNonce((current) => current + 1);
        }}
      >
        Reset demo
      </button>
    </div>
  );

  return (
    <OperationStudio
      active={active}
      trace={trace}
      op={op}
      nonce={nonce}
      speed={speed}
      onSpeed={setSpeed}
      meta={STACK_OPS[op]}
      controls={controls}
      testId="structures-canvas"
      idleNarration="The top of the stack is the last value pushed."
      idleCanvas={<StackDiagram state={base} active={[]} role="idle" />}
      idleMetrics={[{ label: 'Size', value: String(base.items.length) }]}
      select={(step) => ({
        narration: step.description,
        line: step.line,
        tone: step.role === 'error' ? 'warn' : 'calm',
        metrics: [
          { label: 'Size', value: String(step.state.items.length) },
          {
            label: 'Top',
            value: step.state.items.length
              ? String(step.state.items[step.state.items.length - 1])
              : '—',
          },
        ],
        canvas: <StackDiagram state={step.state} active={step.active} role={step.role} />,
      })}
    />
  );
}

function QueueStudio({ active }: { active: boolean }) {
  const [base, setBase] = useState(() => queueFrom([3, 5, 9]));
  const [trace, setTrace] = useState<OpTrace<QueueState> | null>(null);
  const [op, setOp] = useState('enqueue');
  const [valueText, setValueText] = useState('4');
  const [speed, setSpeed] = useState(42);
  const [nonce, setNonce] = useState(0);
  const value = readInteger(valueText);

  function commit(id: string, next: OpTrace<QueueState>) {
    setBase(next.result);
    setTrace(next);
    setOp(id);
    setNonce((current) => current + 1);
  }

  const source = () => trace?.result ?? base;
  const controls = (
    <div className="toolbar-row">
      <label className="field">
        Value
        <input
          value={valueText}
          onChange={(event) => setValueText(event.target.value)}
          inputMode="numeric"
        />
      </label>
      <button
        type="button"
        disabled={value === null}
        onClick={() => value !== null && commit('enqueue', enqueue(source(), value))}
      >
        Enqueue
      </button>
      <button type="button" onClick={() => commit('dequeue', dequeue(source()))}>
        Dequeue
      </button>
      <button type="button" onClick={() => commit('peek', peekQueue(source()))}>
        Peek
      </button>
      <button type="button" onClick={() => commit('clear', clearQueue(source()))}>
        Clear
      </button>
      <button
        type="button"
        onClick={() => {
          setBase(queueFrom([3, 5, 9]));
          setTrace(null);
          setNonce((current) => current + 1);
        }}
      >
        Reset demo
      </button>
    </div>
  );

  return (
    <OperationStudio
      active={active}
      trace={trace}
      op={op}
      nonce={nonce}
      speed={speed}
      onSpeed={setSpeed}
      meta={QUEUE_OPS[op]}
      controls={controls}
      testId="structures-canvas"
      idleNarration="The front leaves first. Enqueue adds at the tail pointer."
      idleCanvas={<QueueDiagram state={base} active={[]} role="idle" />}
      idleMetrics={[{ label: 'Size', value: String(queueValues(base).length) }]}
      select={(step) => {
        const values = queueValues(step.state);
        return {
          narration: step.description,
          line: step.line,
          tone: step.role === 'error' ? 'warn' : 'calm',
          metrics: [
            { label: 'Size', value: String(values.length) },
            { label: 'Front', value: values.length ? String(values[0]) : '—' },
          ],
          canvas: <QueueDiagram state={step.state} active={step.active} role={step.role} />,
        };
      }}
    />
  );
}

function TreeStudio({ active }: { active: boolean }) {
  const demo = [8, 3, 10, 1, 6, 14, 4, 7, 13];
  const [base, setBase] = useState(() => bstFrom(demo));
  const [trace, setTrace] = useState<OpTrace<BSTState> | null>(null);
  const [op, setOp] = useState('insert');
  const [valueText, setValueText] = useState('5');
  const [speed, setSpeed] = useState(48);
  const [nonce, setNonce] = useState(0);
  const value = readInteger(valueText);

  function commit(id: string, next: OpTrace<BSTState>) {
    setBase(next.result);
    setTrace(next);
    setOp(id);
    setNonce((current) => current + 1);
  }

  const source = () => trace?.result ?? base;
  const runTraversal = (order: Traversal) => commit(order, traverse(source(), order));
  const controls = (
    <>
      <div className="toolbar-row">
        <label className="field">
          Value
          <input
            value={valueText}
            onChange={(event) => setValueText(event.target.value)}
            inputMode="numeric"
          />
        </label>
        <button
          type="button"
          disabled={value === null}
          onClick={() => value !== null && commit('insert', insertNode(source(), value))}
        >
          Insert
        </button>
        <button
          type="button"
          disabled={value === null}
          onClick={() => value !== null && commit('search', searchTree(source(), value))}
        >
          Search
        </button>
        <button
          type="button"
          disabled={value === null}
          onClick={() => value !== null && commit('deleteValue', deleteNode(source(), value))}
        >
          Delete
        </button>
        <button
          type="button"
          onClick={() => {
            setBase(bstFrom(demo));
            setTrace(null);
            setNonce((current) => current + 1);
          }}
        >
          Reset demo
        </button>
      </div>
      <div className="toolbar-row">
        <button type="button" onClick={() => runTraversal('inorder')}>
          In-order
        </button>
        <button type="button" onClick={() => runTraversal('preorder')}>
          Pre-order
        </button>
        <button type="button" onClick={() => runTraversal('postorder')}>
          Post-order
        </button>
        <button type="button" onClick={() => runTraversal('level')}>
          Level-order
        </button>
      </div>
    </>
  );

  const orderLabel = op === 'search' ? 'Comparisons' : 'Visit order';

  return (
    <OperationStudio
      active={active}
      trace={trace}
      op={op}
      nonce={nonce}
      speed={speed}
      onSpeed={setSpeed}
      meta={BST_OPS[op]}
      controls={controls}
      testId="structures-canvas"
      idleNarration="Left children are smaller. Right children are larger. Height decides the cost."
      idleCanvas={<TreeDiagram state={base} active={[]} role="idle" />}
      idleMetrics={[{ label: 'Nodes', value: String(nodeCount(base)) }]}
      select={(step) => ({
        narration: step.description,
        line: step.line,
        tone: step.role === 'error' ? 'warn' : 'calm',
        metrics: [{ label: 'Nodes', value: String(nodeCount(step.state)) }],
        canvas: (
          <>
            <TreeDiagram state={step.state} active={step.active} role={step.role} />
            {step.order ? <OrderChips label={orderLabel} values={step.order} /> : null}
          </>
        ),
      })}
    />
  );
}

function OperationStudio<S>({
  active,
  trace,
  op,
  nonce,
  speed,
  onSpeed,
  meta,
  controls,
  testId,
  idleNarration,
  idleCanvas,
  idleMetrics,
  select,
}: {
  active: boolean;
  trace: OpTrace<S> | null;
  op: string;
  nonce: number;
  speed: number;
  onSpeed: (speed: number) => void;
  meta: OperationMeta;
  controls: ReactNode;
  testId: string;
  idleNarration: string;
  idleCanvas: ReactNode;
  idleMetrics: { label: string; value: string }[];
  select: (step: OpStep<S>) => StageFrame;
}) {
  const steps = trace?.steps ?? [];
  return (
    <Stage
      active={active}
      traceKey={`${op}:${nonce}`}
      steps={steps}
      speed={speed}
      onSpeed={onSpeed}
      autoplay={steps.length > 1}
      toolbar={controls}
      code={meta.code}
      complexity={meta.complexity}
      testId={testId}
      idle={{
        narration: idleNarration,
        line: 0,
        metrics: idleMetrics,
        canvas: idleCanvas,
      }}
      select={select}
    />
  );
}

function nodeClass(active: readonly number[], id: number, role: HighlightRole): string {
  return active.includes(id) ? `node-card ${role}` : 'node-card';
}

function LinkedListDiagram({
  state,
  active,
  role,
}: {
  state: LLState;
  active: readonly number[];
  role: HighlightRole;
}) {
  const nodes: { id: number; value: number }[] = [];
  const seen = new Set<number>();
  let current = state.head;
  while (current !== null && !seen.has(current)) {
    seen.add(current);
    const node = state.nodes[current];
    if (!node) break;
    nodes.push({ id: node.id, value: node.value });
    current = node.next;
  }
  if (nodes.length === 0) return <p className="empty-fig">Empty list. Insert a head to begin.</p>;
  return (
    <div className="ll-row">
      {nodes.map((node, index) => (
        <div className="ll-item" key={node.id}>
          <div className={nodeClass(active, node.id, role)}>
            {index === 0 ? <span className="pin">HEAD</span> : null}
            <strong>{node.value}</strong>
          </div>
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </div>
      ))}
      <div className="null-box">null</div>
    </div>
  );
}

function StackDiagram({
  state,
  active,
  role,
}: {
  state: StackState;
  active: readonly number[];
  role: HighlightRole;
}) {
  if (state.items.length === 0) return <p className="empty-fig">Empty stack.</p>;
  return (
    <div className="stack-col">
      <span className="pin">TOP</span>
      {[...state.items].reverse().map((value, reverseIndex) => {
        const index = state.items.length - 1 - reverseIndex;
        return (
          <div className={nodeClass(active, index, role)} key={index}>
            <strong>{value}</strong>
          </div>
        );
      })}
    </div>
  );
}

function QueueDiagram({
  state,
  active,
  role,
}: {
  state: QueueState;
  active: readonly number[];
  role: HighlightRole;
}) {
  const nodes: { id: number; value: number }[] = [];
  const seen = new Set<number>();
  let current = state.head;
  while (current !== null && !seen.has(current)) {
    seen.add(current);
    const node = state.nodes[current];
    if (!node) break;
    nodes.push({ id: node.id, value: node.value });
    current = node.next;
  }
  if (nodes.length === 0) return <p className="empty-fig">Empty queue.</p>;
  return (
    <div className="ll-row">
      {nodes.map((node, index) => (
        <div className="ll-item" key={node.id}>
          <div className={nodeClass(active, node.id, role)}>
            {index === 0 ? <span className="pin">FRONT</span> : null}
            {index === nodes.length - 1 ? <span className="pin rear">REAR</span> : null}
            <strong>{node.value}</strong>
          </div>
          {index < nodes.length - 1 ? (
            <span className="arrow" aria-hidden="true">
              →
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function TreeDiagram({
  state,
  active,
  role,
}: {
  state: BSTState;
  active: readonly number[];
  role: HighlightRole;
}) {
  if (state.root === null) return <p className="empty-fig">Empty tree. Insert a root to begin.</p>;
  const positions = new Map<number, { x: number; y: number }>();
  let cursor = 0;
  let maxDepth = 0;
  const place = (id: number | null, depth: number) => {
    if (id === null) return;
    const node = state.nodes[id];
    if (!node) return;
    maxDepth = Math.max(maxDepth, depth);
    place(node.left, depth + 1);
    positions.set(id, { x: cursor, y: depth });
    cursor += 1;
    place(node.right, depth + 1);
  };
  place(state.root, 0);
  const width = 760;
  const height = Math.max(240, 90 + maxDepth * 86);
  const padX = 36;
  const padY = 42;
  const sx = (x: number) =>
    cursor <= 1 ? width / 2 : padX + (x / (cursor - 1)) * (width - padX * 2);
  const sy = (y: number) => padY + y * Math.min(84, (height - padY - 24) / Math.max(1, maxDepth));
  const edges: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
  const walkEdges = (id: number | null) => {
    if (id === null) return;
    const node = state.nodes[id];
    const from = positions.get(id);
    if (!node || !from) return;
    for (const child of [node.left, node.right]) {
      if (child === null) continue;
      const to = positions.get(child);
      if (!to) continue;
      edges.push({
        key: `${id}-${child}`,
        x1: sx(from.x),
        y1: sy(from.y),
        x2: sx(to.x),
        y2: sy(to.y),
      });
      walkEdges(child);
    }
  };
  walkEdges(state.root);

  return (
    <svg
      className="tree"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Binary search tree"
    >
      {edges.map((edge) => (
        <line
          key={edge.key}
          x1={edge.x1}
          y1={edge.y1}
          x2={edge.x2}
          y2={edge.y2}
          className="tree-edge"
        />
      ))}
      {[...positions.entries()].map(([id, pos]) => {
        const node = state.nodes[id];
        const highlighted = active.includes(id);
        return (
          <g key={id} transform={`translate(${sx(pos.x)} ${sy(pos.y)})`}>
            <circle r="22" className={highlighted ? `tree-node ${role}` : 'tree-node'} />
            <text className="tree-label">{node?.value}</text>
          </g>
        );
      })}
    </svg>
  );
}

function OrderChips({ label, values }: { label: string; values: readonly number[] }) {
  return (
    <div className="order">
      <span>{label}</span>
      {values.length === 0 ? <em>none yet</em> : null}
      {values.map((value, index) => (
        <b key={`${value}-${index}`}>{value}</b>
      ))}
    </div>
  );
}
