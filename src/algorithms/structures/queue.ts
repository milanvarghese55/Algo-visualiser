import type { HighlightRole, OpStep, OpTrace, QNode, QueueState } from './types';

export function emptyQueue(): QueueState {
  return { nodes: {}, head: null, tail: null, nextId: 1 };
}

export function queueValues(state: QueueState): number[] {
  const values: number[] = [];
  const seen = new Set<number>();
  let current = state.head;
  while (current !== null) {
    if (seen.has(current)) break;
    seen.add(current);
    const node = state.nodes[current];
    if (!node) break;
    values.push(node.value);
    current = node.next;
  }
  return values;
}

interface FinishInfo {
  found?: boolean;
  error?: string;
}

class QueueEditor {
  nodes: Record<number, QNode> = {};
  head: number | null;
  tail: number | null;
  nextId: number;
  private readonly steps: OpStep<QueueState>[] = [];

  constructor(state: QueueState) {
    for (const key of Object.keys(state.nodes)) {
      const node = state.nodes[Number(key)];
      this.nodes[node.id] = { ...node };
    }
    this.head = state.head;
    this.tail = state.tail;
    this.nextId = state.nextId;
  }

  shot(line: number, description: string, active: readonly number[], role: HighlightRole): void {
    this.steps.push({
      state: this.clone(),
      line,
      description,
      active: [...active],
      role,
    });
  }

  alloc(value: number): number {
    const id = this.nextId;
    this.nextId += 1;
    this.nodes[id] = { id, value, next: null };
    return id;
  }

  finish(info: FinishInfo = {}): OpTrace<QueueState> {
    return { steps: this.steps, result: this.clone(), ...info };
  }

  private clone(): QueueState {
    const nodes: Record<number, QNode> = {};
    for (const key of Object.keys(this.nodes)) {
      const node = this.nodes[Number(key)];
      nodes[node.id] = { ...node };
    }
    return { nodes, head: this.head, tail: this.tail, nextId: this.nextId };
  }
}

export function queueFrom(values: readonly number[]): QueueState {
  return values.reduce((state, value) => enqueue(state, value).result, emptyQueue());
}

export function enqueue(state: QueueState, value: number): OpTrace<QueueState> {
  const editor = new QueueEditor(state);
  editor.shot(0, `Enqueue ${value} at the rear.`, [], 'idle');
  const id = editor.alloc(value);
  editor.shot(1, `Create a node holding ${value}.`, [id], 'insert');
  if (editor.tail === null) {
    editor.head = id;
    editor.tail = id;
    editor.shot(2, `The queue was empty. Head and tail both point at ${value}.`, [id], 'found');
    return editor.finish();
  }
  editor.nodes[editor.tail] = { ...editor.nodes[editor.tail], next: id };
  const previous = editor.tail;
  editor.tail = id;
  editor.shot(
    3,
    `Link the old tail to ${value} and move the tail pointer. Enqueue is O(1).`,
    [previous, id],
    'insert',
  );
  return editor.finish();
}

export function dequeue(state: QueueState): OpTrace<QueueState> {
  const editor = new QueueEditor(state);
  if (editor.head === null) {
    editor.shot(1, 'Queue underflow: dequeue on an empty queue does nothing.', [], 'error');
    return editor.finish({ error: 'underflow' });
  }
  const removed = editor.head;
  const value = editor.nodes[removed].value;
  editor.shot(2, `Dequeue ${value} from the front.`, [removed], 'delete');
  editor.head = editor.nodes[removed].next;
  delete editor.nodes[removed];
  if (editor.head === null) editor.tail = null;
  editor.shot(
    editor.head === null ? 4 : 3,
    editor.head === null
      ? `${value} left, and the queue is now empty. Tail is cleared too.`
      : `${value} left. The new front is ${editor.nodes[editor.head].value}. Dequeue is O(1).`,
    editor.head === null ? [] : [editor.head],
    'delete',
  );
  return editor.finish();
}

export function peekQueue(state: QueueState): OpTrace<QueueState> {
  const editor = new QueueEditor(state);
  if (editor.head === null) {
    editor.shot(1, 'The queue is empty, so peek has nothing to read.', [], 'error');
    return editor.finish({ error: 'underflow' });
  }
  editor.shot(
    2,
    `Peek reads ${editor.nodes[editor.head].value} and leaves the queue unchanged.`,
    [editor.head],
    'found',
  );
  return editor.finish();
}

export function clearQueue(state: QueueState): OpTrace<QueueState> {
  const editor = new QueueEditor(state);
  const wasEmpty = editor.head === null;
  editor.head = null;
  editor.tail = null;
  editor.nodes = {};
  editor.shot(
    1,
    wasEmpty ? 'The queue is already empty.' : 'Drop every node. Head and tail are null.',
    [],
    'delete',
  );
  return editor.finish();
}
