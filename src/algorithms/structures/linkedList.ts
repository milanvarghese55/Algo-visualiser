import type { HighlightRole, LLNode, LLState, OpStep, OpTrace } from './types';

export function emptyList(): LLState {
  return { nodes: {}, head: null, nextId: 1 };
}

export function listValues(state: LLState): number[] {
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

class ListEditor {
  nodes: Record<number, LLNode>;
  head: number | null;
  nextId: number;
  private readonly steps: OpStep<LLState>[] = [];

  constructor(state: LLState) {
    this.nodes = {};
    for (const key of Object.keys(state.nodes)) {
      const node = state.nodes[Number(key)];
      this.nodes[node.id] = { ...node };
    }
    this.head = state.head;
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

  alloc(value: number, next: number | null): number {
    const id = this.nextId;
    this.nextId += 1;
    this.nodes[id] = { id, value, next };
    return id;
  }

  finish(info: FinishInfo = {}): OpTrace<LLState> {
    return { steps: this.steps, result: this.clone(), ...info };
  }

  private clone(): LLState {
    const nodes: Record<number, LLNode> = {};
    for (const key of Object.keys(this.nodes)) {
      const node = this.nodes[Number(key)];
      nodes[node.id] = { ...node };
    }
    return { nodes, head: this.head, nextId: this.nextId };
  }
}

export function listFrom(values: readonly number[]): LLState {
  return values.reduce((state, value) => insertTail(state, value).result, emptyList());
}

export function insertHead(state: LLState, value: number): OpTrace<LLState> {
  const editor = new ListEditor(state);
  editor.shot(0, `Insert ${value} at the head.`, [], 'idle');
  const id = editor.alloc(value, editor.head);
  editor.shot(1, `Create a node holding ${value}.`, [id], 'insert');
  editor.shot(2, 'Point the new node at the current head.', [id], 'insert');
  editor.head = id;
  editor.shot(3, `Head now holds ${value}. This is O(1): no walk is required.`, [id], 'found');
  return editor.finish();
}

export function insertTail(state: LLState, value: number): OpTrace<LLState> {
  const editor = new ListEditor(state);
  editor.shot(0, `Insert ${value} at the tail.`, [], 'idle');
  if (editor.head === null) {
    const id = editor.alloc(value, null);
    editor.head = id;
    editor.shot(1, `The list is empty, so ${value} becomes the head.`, [id], 'insert');
    return editor.finish();
  }
  let current = editor.head;
  editor.shot(2, `Start at the head, ${editor.nodes[current].value}.`, [current], 'walk');
  while (editor.nodes[current].next !== null) {
    current = editor.nodes[current].next as number;
    editor.shot(3, `Advance to ${editor.nodes[current].value}.`, [current], 'walk');
  }
  const id = editor.alloc(value, null);
  editor.nodes[current] = { ...editor.nodes[current], next: id };
  editor.shot(
    4,
    `Link ${editor.nodes[current].value} to the new tail ${value}. A singly linked list with no tail pointer walks O(n).`,
    [current, id],
    'insert',
  );
  return editor.finish();
}

export function insertAt(state: LLState, index: number, value: number): OpTrace<LLState> {
  const editor = new ListEditor(state);
  editor.shot(0, `Insert ${value} at index ${index}.`, [], 'idle');
  if (!Number.isInteger(index) || index < 0) {
    editor.shot(3, `Index ${index} is out of range.`, [], 'error');
    return editor.finish({ error: 'out-of-range' });
  }
  if (editor.head === null) {
    if (index !== 0) {
      editor.shot(3, `Index ${index} is out of range on an empty list.`, [], 'error');
      return editor.finish({ error: 'out-of-range' });
    }
    const id = editor.alloc(value, null);
    editor.head = id;
    editor.shot(1, `Index 0 on an empty list: ${value} becomes the head.`, [id], 'insert');
    return editor.finish();
  }
  if (index === 0) {
    const id = editor.alloc(value, editor.head);
    editor.head = id;
    editor.shot(1, `Index 0 rewires the head to ${value}.`, [id], 'insert');
    return editor.finish();
  }

  let current = editor.head;
  let walked = 0;
  editor.shot(2, `Walk to the node just before index ${index}.`, [current], 'walk');
  while (walked < index - 1) {
    const next = editor.nodes[current].next;
    if (next === null) {
      editor.shot(3, `Index ${index} is past the end of the list.`, [current], 'error');
      return editor.finish({ error: 'out-of-range' });
    }
    current = next;
    walked += 1;
    editor.shot(2, `Advance to ${editor.nodes[current].value}.`, [current], 'walk');
  }
  const id = editor.alloc(value, editor.nodes[current].next);
  editor.shot(
    4,
    `The new node takes the tail that used to follow ${editor.nodes[current].value}.`,
    [id],
    'insert',
  );
  editor.nodes[current] = { ...editor.nodes[current], next: id };
  editor.shot(
    5,
    `Link ${editor.nodes[current].value} forward to ${value}.`,
    [current, id],
    'insert',
  );
  return editor.finish();
}

export function deleteValue(state: LLState, value: number): OpTrace<LLState> {
  const editor = new ListEditor(state);
  editor.shot(0, `Delete the first node holding ${value}.`, [], 'idle');
  if (editor.head === null) {
    editor.shot(1, 'The list is empty, so there is nothing to delete.', [], 'error');
    return editor.finish({ found: false, error: 'not-found' });
  }
  if (editor.nodes[editor.head].value === value) {
    const removed = editor.head;
    editor.shot(2, `The head holds ${value}. Bypass it.`, [removed], 'delete');
    editor.head = editor.nodes[removed].next;
    delete editor.nodes[removed];
    editor.shot(
      2,
      `${value} is unlinked. Head moves forward.`,
      editor.head === null ? [] : [editor.head],
      'delete',
    );
    return editor.finish({ found: true });
  }

  let current = editor.head;
  editor.shot(3, `Head is ${editor.nodes[current].value}. Keep walking.`, [current], 'walk');
  while (editor.nodes[current].next !== null) {
    const next = editor.nodes[current].next as number;
    if (editor.nodes[next].value === value) {
      editor.shot(5, `Bypass ${value}.`, [current, next], 'delete');
      editor.nodes[current] = { ...editor.nodes[current], next: editor.nodes[next].next };
      delete editor.nodes[next];
      editor.shot(5, `${value} is unlinked.`, [current], 'delete');
      return editor.finish({ found: true });
    }
    current = next;
    editor.shot(
      3,
      `Compare ${editor.nodes[current].value} and keep walking.`,
      [current],
      'compare',
    );
  }
  editor.shot(4, `${value} is not in the list.`, [current], 'error');
  return editor.finish({ found: false, error: 'not-found' });
}

export function searchList(state: LLState, value: number): OpTrace<LLState> {
  const editor = new ListEditor(state);
  editor.shot(
    1,
    `Search for ${value}, starting at the head.`,
    editor.head === null ? [] : [editor.head],
    'walk',
  );
  let current = editor.head;
  let index = 0;
  while (current !== null) {
    const node = editor.nodes[current];
    if (node.value === value) {
      editor.shot(3, `Found ${value} at index ${index}.`, [current], 'found');
      return editor.finish({ found: true });
    }
    editor.shot(2, `${node.value} is not ${value}.`, [current], 'compare');
    current = node.next;
    index += 1;
    if (current !== null)
      editor.shot(4, `Advance to ${editor.nodes[current].value}.`, [current], 'walk');
  }
  editor.shot(5, `${value} is not in the list.`, [], 'error');
  return editor.finish({ found: false, error: 'not-found' });
}

export function reverseList(state: LLState): OpTrace<LLState> {
  const editor = new ListEditor(state);
  let previous: number | null = null;
  let current = editor.head;
  editor.shot(1, 'prev ← null, current ← head.', current === null ? [] : [current], 'walk');
  if (current === null) {
    editor.shot(2, 'The list is empty, so reversing it changes nothing.', [], 'idle');
    return editor.finish();
  }
  while (current !== null) {
    const next: number | null = editor.nodes[current].next;
    editor.shot(3, `Remember the old next of ${editor.nodes[current].value}.`, [current], 'walk');
    editor.nodes[current] = { ...editor.nodes[current], next: previous };
    editor.shot(
      4,
      `Point ${editor.nodes[current].value} backward${previous === null ? ' to null' : ` at ${editor.nodes[previous].value}`}.`,
      previous === null ? [current] : [current, previous],
      'insert',
    );
    previous = current;
    current = next;
    editor.shot(
      5,
      current === null
        ? 'Current has fallen off the end.'
        : `Advance current to ${editor.nodes[current].value}.`,
      [previous, ...(current === null ? [] : [current])],
      'walk',
    );
  }
  editor.head = previous;
  editor.shot(
    6,
    'head ← prev. The list is reversed, in O(n) time and O(1) extra space.',
    previous === null ? [] : [previous],
    'found',
  );
  return editor.finish();
}
