import { describe, expect, it } from 'vitest';
import {
  BST_OPS,
  LIST_OPS,
  QUEUE_OPS,
  STACK_OPS,
  bstFrom,
  clearQueue,
  clearStack,
  deleteFromList,
  deleteNode,
  dequeue,
  emptyList,
  emptyQueue,
  emptyStack,
  emptyTree,
  enqueue,
  inorder,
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
  stackFrom,
  traverse,
  type BSTState,
  type LLState,
  type OpTrace,
  type QueueState,
  type StackState,
} from './index';

function expectClosed<S>(trace: OpTrace<S>, lines: number): void {
  expect(trace.steps.length).toBeGreaterThan(0);
  expect(trace.steps[trace.steps.length - 1]?.state).toEqual(trace.result);
  for (const step of trace.steps) {
    expect(step.line).toBeGreaterThanOrEqual(0);
    expect(step.line).toBeLessThanOrEqual(lines);
    expect(step.description.length).toBeGreaterThan(0);
  }
}

describe('singly linked list', () => {
  it('inserts at the head, tail, and middle, then deletes, searches, and reverses', () => {
    let state = emptyList();
    state = insertTail(state, 1).result;
    state = insertTail(state, 2).result;
    state = insertHead(state, 0).result;
    expect(listValues(state)).toEqual([0, 1, 2]);

    const at = insertAt(state, 2, 9);
    expectClosed(at, LIST_OPS.insertAt.code.length);
    state = at.result;
    expect(listValues(state)).toEqual([0, 1, 9, 2]);

    state = insertAt(state, 0, -1).result;
    state = insertAt(state, listValues(state).length, 7).result;
    expect(listValues(state)).toEqual([-1, 0, 1, 9, 2, 7]);

    const missing = deleteFromList(state, 100);
    expect(missing.found).toBe(false);
    expect(listValues(missing.result)).toEqual(listValues(state));
    state = deleteFromList(state, -1).result;
    state = deleteFromList(state, 9).result;
    state = deleteFromList(state, 7).result;
    expect(listValues(state)).toEqual([0, 1, 2]);

    expect(searchList(state, 1).found).toBe(true);
    expect(searchList(state, 5).found).toBe(false);
    expect(searchList(emptyList(), 1).found).toBe(false);

    const reversed = reverseList(state);
    expectClosed(reversed, LIST_OPS.reverse.code.length);
    expect(listValues(reversed.result)).toEqual([2, 1, 0]);
    expect(listValues(reverseList(reversed.result).result)).toEqual([0, 1, 2]);
    expect(listValues(reverseList(emptyList()).result)).toEqual([]);
    expect(listValues(reverseList(listFrom([4])).result)).toEqual([4]);
  });

  it('rejects indexes outside the list and does not mutate the input', () => {
    const state = listFrom([1, 2, 3]);
    const snapshot = structuredClone(state);
    expect(insertAt(state, -1, 8).error).toBe('out-of-range');
    expect(insertAt(state, 4, 8).error).toBe('out-of-range');
    expect(listValues(insertAt(state, 4, 8).result)).toEqual([1, 2, 3]);
    expect(deleteFromList(emptyList(), 1).error).toBe('not-found');
    insertHead(state, 9);
    reverseList(state);
    expect(state).toEqual(snapshot);
    expect(Object.keys(reverseList(state).result.nodes)).toHaveLength(3);
  });

  it('keeps every node reachable from the head', () => {
    let state = listFrom([4, 8, 15, 16]);
    state = deleteFromList(state, 8).result;
    state = insertAt(state, 1, 5).result;
    state = reverseList(state).result;
    expect(listValues(state)).toEqual([16, 15, 5, 4]);
    expect(Object.keys(state.nodes)).toHaveLength(listValues(state).length);
    let current = state.head;
    const seen = new Set<number>();
    while (current !== null) {
      expect(seen.has(current)).toBe(false);
      seen.add(current);
      current = state.nodes[current].next;
    }
  });
});

describe('stack', () => {
  it('pushes and pops in LIFO order and rejects an empty pop or peek', () => {
    let state = emptyStack();
    expect(pop(state).error).toBe('underflow');
    expect(peekStack(state).error).toBe('underflow');
    state = push(state, 2).result;
    state = push(state, 7).result;
    state = push(state, 11).result;
    expect(state.items).toEqual([2, 7, 11]);
    expectClosed(push(stackFrom([2]), 7), STACK_OPS.push.code.length);
    const peeked = peekStack(state);
    expect(peeked.result.items).toEqual([2, 7, 11]);
    expect(peeked.steps[0]?.active).toEqual([2]);
    state = pop(state).result;
    expect(state.items).toEqual([2, 7]);
    state = clearStack(state).result;
    expect(state.items).toEqual([]);
    expect(pop(state).result.items).toEqual([]);
  });

  it('does not alias snapshots or the original items array', () => {
    const state = stackFrom([1, 2]);
    const trace = pop(state);
    (trace.steps[0].state.items as number[])[0] = 9;
    expect(trace.result.items).toEqual([1]);
    expect(state.items).toEqual([1, 2]);
  });
});

describe('queue', () => {
  it('enqueues and dequeues in FIFO order', () => {
    let state = emptyQueue();
    expect(dequeue(state).error).toBe('underflow');
    expect(peekQueue(state).error).toBe('underflow');
    state = enqueue(state, 1).result;
    state = enqueue(state, 2).result;
    expect(queueValues(state)).toEqual([1, 2]);
    expect(state.tail).not.toBeNull();
    expect(state.nodes[state.tail as number]?.value).toBe(2);
    expect(state.nodes[state.tail as number]?.next).toBeNull();

    const left = dequeue(state);
    expectClosed(left, QUEUE_OPS.dequeue.code.length);
    state = left.result;
    expect(queueValues(state)).toEqual([2]);
    state = enqueue(state, 3).result;
    expect(queueValues(state)).toEqual([2, 3]);
    state = dequeue(state).result;
    state = dequeue(state).result;
    expect(queueValues(state)).toEqual([]);
    expect(state.head).toBeNull();
    expect(state.tail).toBeNull();
    expect(dequeue(state).error).toBe('underflow');

    const filled = queueFrom([3, 5, 9]);
    expect(peekQueue(filled).result).toEqual(filled);
    expect(queueValues(clearQueue(filled).result)).toEqual([]);
    expect(queueValues(clearQueue(emptyQueue()).result)).toEqual([]);
  });

  it('does not mutate the queue it was given', () => {
    const state = queueFrom([4, 5]);
    const snapshot = structuredClone(state);
    enqueue(state, 6);
    dequeue(state);
    expect(state).toEqual(snapshot);
  });
});

describe('binary search tree', () => {
  const demo = [8, 3, 10, 1, 6, 14, 4, 7, 13];

  it('inserts in order, rejects duplicates, and searches the comparison path', () => {
    const tree = bstFrom(demo);
    expect(inorder(tree)).toEqual([1, 3, 4, 6, 7, 8, 10, 13, 14]);
    expect(nodeCount(tree)).toBe(demo.length);

    const duplicate = insertNode(tree, 8);
    expect(duplicate.error).toBe('duplicate');
    expect(inorder(duplicate.result)).toEqual(inorder(tree));
    expect(nodeCount(duplicate.result)).toBe(nodeCount(tree));

    const inserted = insertNode(tree, 2);
    expectClosed(inserted, BST_OPS.insert.code.length);
    expect(inorder(inserted.result)).toEqual([1, 2, 3, 4, 6, 7, 8, 10, 13, 14]);

    const found = searchTree(tree, 7);
    expect(found.found).toBe(true);
    expect(found.order).toEqual([8, 3, 6, 7]);
    const missing = searchTree(tree, 2);
    expect(missing.found).toBe(false);
    expect(missing.order).toEqual([8, 3, 1]);
    expect(searchTree(emptyTree(), 1).found).toBe(false);
  });

  it('deletes nodes with zero, one, and two children', () => {
    const tree = bstFrom(demo);

    const leaf = deleteNode(tree, 1);
    expect(leaf.found).toBe(true);
    expect(nodeCount(leaf.result)).toBe(nodeCount(tree) - 1);
    expect(inorder(leaf.result)).toEqual([3, 4, 6, 7, 8, 10, 13, 14]);

    const oneChild = deleteNode(tree, 14);
    expect(oneChild.found).toBe(true);
    expect(inorder(oneChild.result)).toEqual([1, 3, 4, 6, 7, 8, 10, 13]);
    expect(nodeCount(oneChild.result)).toBe(nodeCount(tree) - 1);

    const twoChildren = deleteNode(tree, 3);
    expectClosed(twoChildren, BST_OPS.deleteValue.code.length);
    expect(twoChildren.found).toBe(true);
    expect(inorder(twoChildren.result)).toEqual([1, 4, 6, 7, 8, 10, 13, 14]);
    expect(nodeCount(twoChildren.result)).toBe(nodeCount(tree) - 1);

    const root = deleteNode(bstFrom([5, 3, 8, 1, 4, 9]), 5);
    expect(inorder(root.result)).toEqual([1, 3, 4, 8, 9]);

    const only = deleteNode(bstFrom([4]), 4);
    expect(only.result.root).toBeNull();
    expect(inorder(only.result)).toEqual([]);

    const aloneChild = deleteNode(bstFrom([2, 1]), 2);
    expect(inorder(aloneChild.result)).toEqual([1]);

    const absent = deleteNode(tree, 100);
    expect(absent.found).toBe(false);
    expect(inorder(absent.result)).toEqual(inorder(tree));
    expect(deleteNode(emptyTree(), 1).found).toBe(false);
  });

  it('walks all four traversals, including an empty tree', () => {
    const tree = bstFrom(demo);
    expect(traverse(tree, 'inorder').order).toEqual([1, 3, 4, 6, 7, 8, 10, 13, 14]);
    expect(traverse(tree, 'preorder').order).toEqual([8, 3, 1, 6, 4, 7, 10, 14, 13]);
    expect(traverse(tree, 'postorder').order).toEqual([1, 4, 7, 6, 3, 13, 14, 10, 8]);
    expect(traverse(tree, 'level').order).toEqual([8, 3, 10, 1, 6, 14, 4, 7, 13]);
    expect(traverse(tree, 'inorder').result).toEqual(tree);

    for (const orderName of ['inorder', 'preorder', 'postorder', 'level'] as const) {
      expect(traverse(emptyTree(), orderName).order).toEqual([]);
    }

    const visits = traverse(tree, 'level').steps.filter((step) => step.role === 'visit');
    expect(visits.map((step) => step.order?.[step.order.length - 1])).toEqual([
      8, 3, 10, 1, 6, 14, 4, 7, 13,
    ]);
  });

  it('does not mutate the tree passed in', () => {
    const tree = bstFrom([4, 2, 6]);
    const snapshot = structuredClone(tree);
    insertNode(tree, 5);
    deleteNode(tree, 2);
    searchTree(tree, 6);
    expect(tree).toEqual(snapshot);
  });
});

describe('operation traces stay replayable', () => {
  it('can be indexed in any order without changing later steps', () => {
    const traces: OpTrace<LLState | StackState | QueueState | BSTState>[] = [
      reverseList(listFrom([1, 2, 3, 4])),
      push(stackFrom([1]), 2),
      dequeue(queueFrom([1, 2, 3])),
      deleteNode(bstFrom([8, 3, 10, 1, 6]), 3),
    ];
    for (const trace of traces) {
      const early = structuredClone(trace.steps[0]);
      (trace.steps[0] as { description: string }).description = 'mutated';
      expect(trace.steps[1]?.description).not.toBe('mutated');
      expect(early.description).not.toBe('mutated');
    }
  });
});
