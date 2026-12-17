import type { BSTNode, BSTState, HighlightRole, OpStep, OpTrace, Traversal } from './types';

export function emptyTree(): BSTState {
  return { nodes: {}, root: null, nextId: 1 };
}

export function inorder(state: BSTState): number[] {
  const values: number[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    const node = state.nodes[id];
    walk(node.left);
    values.push(node.value);
    walk(node.right);
  };
  walk(state.root);
  return values;
}

export function nodeCount(state: BSTState): number {
  return Object.keys(state.nodes).length;
}

interface FinishInfo {
  found?: boolean;
  order?: number[];
  error?: string;
}

class TreeEditor {
  nodes: Record<number, BSTNode> = {};
  root: number | null;
  nextId: number;
  private readonly steps: OpStep<BSTState>[] = [];

  constructor(state: BSTState) {
    for (const key of Object.keys(state.nodes)) {
      const node = state.nodes[Number(key)];
      this.nodes[node.id] = { ...node };
    }
    this.root = state.root;
    this.nextId = state.nextId;
  }

  shot(
    line: number,
    description: string,
    active: readonly number[],
    role: HighlightRole,
    order?: readonly number[],
  ): void {
    this.steps.push({
      state: this.clone(),
      line,
      description,
      active: [...active],
      role,
      ...(order ? { order: [...order] } : {}),
    });
  }

  alloc(value: number): number {
    const id = this.nextId;
    this.nextId += 1;
    this.nodes[id] = { id, value, left: null, right: null };
    return id;
  }

  parentOf(id: number): number | null {
    if (this.root === null || this.root === id) return null;
    const stack = [this.root];
    while (stack.length > 0) {
      const current = stack.pop() as number;
      const node = this.nodes[current];
      if (node.left === id || node.right === id) return current;
      if (node.right !== null) stack.push(node.right);
      if (node.left !== null) stack.push(node.left);
    }
    return null;
  }

  /** Replace `id` with `replacement` in its parent link, then drop `id`. */
  splice(id: number, replacement: number | null): void {
    const parent = this.parentOf(id);
    if (parent === null) {
      this.root = replacement;
    } else if (this.nodes[parent].left === id) {
      this.nodes[parent] = { ...this.nodes[parent], left: replacement };
    } else {
      this.nodes[parent] = { ...this.nodes[parent], right: replacement };
    }
    delete this.nodes[id];
  }

  finish(info: FinishInfo = {}): OpTrace<BSTState> {
    return { steps: this.steps, result: this.clone(), ...info };
  }

  private clone(): BSTState {
    const nodes: Record<number, BSTNode> = {};
    for (const key of Object.keys(this.nodes)) {
      const node = this.nodes[Number(key)];
      nodes[node.id] = { ...node };
    }
    return { nodes, root: this.root, nextId: this.nextId };
  }
}

export function bstFrom(values: readonly number[]): BSTState {
  return values.reduce((state, value) => insertNode(state, value).result, emptyTree());
}

export function insertNode(state: BSTState, value: number): OpTrace<BSTState> {
  const editor = new TreeEditor(state);
  editor.shot(0, `Insert ${value}.`, [], 'idle');
  if (editor.root === null) {
    const id = editor.alloc(value);
    editor.root = id;
    editor.shot(1, `The tree is empty. ${value} becomes the root.`, [id], 'insert');
    return editor.finish();
  }

  let current = editor.root;
  editor.shot(2, `Start at the root ${editor.nodes[current].value}.`, [current], 'walk');
  while (true) {
    const node = editor.nodes[current];
    if (value === node.value) {
      editor.shot(
        3,
        `${value} is already in the tree. This BST rejects duplicates.`,
        [current],
        'error',
      );
      return editor.finish({ found: true, error: 'duplicate' });
    }
    if (value < node.value) {
      editor.shot(4, `${value} < ${node.value}, so go left.`, [current], 'compare');
      if (node.left === null) {
        const id = editor.alloc(value);
        editor.nodes[current] = { ...editor.nodes[current], left: id };
        editor.shot(
          5,
          `Attach ${value} as the left child of ${node.value}.`,
          [current, id],
          'insert',
        );
        return editor.finish();
      }
      current = node.left;
    } else {
      editor.shot(4, `${value} > ${node.value}, so go right.`, [current], 'compare');
      if (node.right === null) {
        const id = editor.alloc(value);
        editor.nodes[current] = { ...editor.nodes[current], right: id };
        editor.shot(
          5,
          `Attach ${value} as the right child of ${node.value}.`,
          [current, id],
          'insert',
        );
        return editor.finish();
      }
      current = node.right;
    }
  }
}

export function searchTree(state: BSTState, value: number): OpTrace<BSTState> {
  const editor = new TreeEditor(state);
  const seen: number[] = [];
  if (editor.root === null) {
    editor.shot(1, 'The tree is empty.', [], 'error', seen);
    return editor.finish({ found: false, order: seen, error: 'not-found' });
  }
  let current: number | null = editor.root;
  editor.shot(
    1,
    `Start at the root ${editor.nodes[editor.root].value}.`,
    [editor.root],
    'walk',
    seen,
  );
  while (current !== null) {
    const node: BSTNode = editor.nodes[current];
    seen.push(node.value);
    if (node.value === value) {
      editor.shot(3, `Found ${value}.`, [current], 'found', seen);
      return editor.finish({ found: true, order: [...seen] });
    }
    if (value < node.value) {
      editor.shot(4, `${value} < ${node.value}, go left.`, [current], 'compare', seen);
      current = node.left;
    } else {
      editor.shot(4, `${value} > ${node.value}, go right.`, [current], 'compare', seen);
      current = node.right;
    }
    if (current !== null) {
      editor.shot(2, `Now looking at ${editor.nodes[current].value}.`, [current], 'walk', seen);
    }
  }
  editor.shot(5, `${value} is not in the tree.`, [], 'error', seen);
  return editor.finish({ found: false, order: [...seen], error: 'not-found' });
}

export function deleteValue(state: BSTState, value: number): OpTrace<BSTState> {
  const editor = new TreeEditor(state);
  editor.shot(
    1,
    `Search for ${value} before deleting it.`,
    editor.root === null ? [] : [editor.root],
    'walk',
  );
  if (editor.root === null) {
    editor.shot(2, 'The tree is empty.', [], 'error');
    return editor.finish({ found: false, error: 'not-found' });
  }

  let current: number | null = editor.root;
  while (current !== null && editor.nodes[current].value !== value) {
    const node: BSTNode = editor.nodes[current];
    if (value < node.value) {
      editor.shot(1, `${value} < ${node.value}, go left.`, [current], 'compare');
      current = node.left;
    } else {
      editor.shot(1, `${value} > ${node.value}, go right.`, [current], 'compare');
      current = node.right;
    }
  }
  if (current === null) {
    editor.shot(2, `${value} is not in the tree, so nothing is deleted.`, [], 'error');
    return editor.finish({ found: false, error: 'not-found' });
  }

  const target = current;
  const node = editor.nodes[target];
  const left = node.left;
  const right = node.right;

  if (left === null && right === null) {
    editor.shot(3, `${value} is a leaf. Unlink it from its parent.`, [target], 'delete');
    editor.splice(target, null);
    editor.shot(3, `${value} has been removed.`, [], 'delete');
    return editor.finish({ found: true });
  }

  if (left === null || right === null) {
    const child = (left ?? right) as number;
    editor.shot(
      4,
      `${value} has one child, ${editor.nodes[child].value}. The child takes its place.`,
      [target, child],
      'delete',
    );
    editor.splice(target, child);
    editor.shot(4, `${editor.nodes[child].value} replaces ${value}.`, [child], 'delete');
    return editor.finish({ found: true });
  }

  let successor = right;
  editor.shot(
    5,
    `${value} has two children. Find the in-order successor in the right subtree.`,
    [target, successor],
    'walk',
  );
  while (editor.nodes[successor].left !== null) {
    successor = editor.nodes[successor].left as number;
    editor.shot(
      5,
      `The successor walk continues at ${editor.nodes[successor].value}.`,
      [target, successor],
      'walk',
    );
  }
  const successorValue = editor.nodes[successor].value;
  const successorChild = editor.nodes[successor].right;
  editor.nodes[target] = { ...editor.nodes[target], value: successorValue };
  editor.shot(
    6,
    `Copy successor ${successorValue} into the node that held ${value}. The value appears twice for a moment.`,
    [target, successor],
    'insert',
  );
  editor.splice(successor, successorChild);
  editor.shot(
    7,
    `Delete the original successor. It had ${successorChild === null ? 'no children' : 'only a right child'}.`,
    successorChild === null ? [target] : [target, successorChild],
    'delete',
  );
  return editor.finish({ found: true });
}

export function traverse(state: BSTState, orderName: Traversal): OpTrace<BSTState> {
  const editor = new TreeEditor(state);
  const order: number[] = [];

  const visit = (id: number, line: number, description: string): void => {
    order.push(editor.nodes[id].value);
    editor.shot(line, description, [id], 'visit', order);
  };

  if (orderName === 'level') {
    if (editor.root === null) {
      editor.shot(1, 'The tree is empty, so the level-order walk is empty.', [], 'idle', []);
      return editor.finish({ order: [] });
    }
    const queue = [editor.root];
    editor.shot(1, 'Enqueue the root.', [editor.root], 'walk', []);
    while (queue.length > 0) {
      const id = queue.shift() as number;
      visit(id, 3, `Visit ${editor.nodes[id].value}.`);
      const node = editor.nodes[id];
      if (node.left !== null) queue.push(node.left);
      if (node.right !== null) queue.push(node.right);
      editor.shot(
        4,
        node.left === null && node.right === null
          ? `${node.value} has no children to enqueue.`
          : `Enqueue the children of ${node.value}.`,
        [...queue],
        'walk',
        order,
      );
    }
    return editor.finish({ order: [...order] });
  }

  const visitLine = orderName === 'preorder' ? 2 : orderName === 'inorder' ? 3 : 4;
  const label =
    orderName === 'preorder' ? 'pre-order' : orderName === 'inorder' ? 'in-order' : 'post-order';

  const walk = (id: number | null): void => {
    if (id === null) return;
    const node = editor.nodes[id];
    if (orderName === 'preorder') visit(id, visitLine, `Visit ${node.value} before its children.`);
    walk(node.left);
    if (orderName === 'inorder') visit(id, visitLine, `Visit ${node.value} between its subtrees.`);
    walk(node.right);
    if (orderName === 'postorder') visit(id, visitLine, `Visit ${node.value} after its children.`);
  };

  if (editor.root === null) {
    editor.shot(2, `The tree is empty, so the ${label} walk is empty.`, [], 'idle', []);
    return editor.finish({ order: [] });
  }
  editor.shot(2, `Begin ${label} traversal at the root.`, [editor.root], 'walk', []);
  walk(editor.root);
  return editor.finish({ order: [...order] });
}
