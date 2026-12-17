import type { ComplexityInfo, OperationMeta, StructureId, Traversal } from './types';

const linear: ComplexityInfo = {
  best: 'O(1)',
  average: 'O(n)',
  worst: 'O(n)',
  space: 'O(1)',
  trait: 'Singly linked',
  summary:
    'The pointer walk is proportional to the length of the list. Only the head update is constant time.',
};

export const LIST_OPS: Record<string, OperationMeta> = {
  insertHead: {
    id: 'insertHead',
    name: 'Insert head',
    code: ['node ← Node(value)', 'node.next ← head', 'head ← node'],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'Singly linked',
      summary: 'The new node points at the old head, then head moves. Nothing else is visited.',
    },
  },
  insertTail: {
    id: 'insertTail',
    name: 'Insert tail',
    code: [
      'if head is null, head ← Node(value)',
      'current ← head',
      'while current.next ≠ null, advance',
      'current.next ← Node(value)',
    ],
    complexity: linear,
  },
  insertAt: {
    id: 'insertAt',
    name: 'Insert at index',
    code: [
      'if index = 0, insert at the head',
      'walk to the node at index − 1',
      'if the walk falls off, the index is invalid',
      'node.next ← current.next',
      'current.next ← node',
    ],
    complexity: linear,
  },
  deleteValue: {
    id: 'deleteValue',
    name: 'Delete value',
    code: [
      'if head is null, stop',
      'if head.value = value, head ← head.next',
      'walk while current.next exists',
      'if the value never appears, stop',
      'current.next ← current.next.next',
    ],
    complexity: linear,
  },
  search: {
    id: 'search',
    name: 'Search',
    code: [
      'current ← head',
      'while current ≠ null',
      '  if current.value = value, found',
      '  current ← current.next',
      'not found',
    ],
    complexity: linear,
  },
  reverse: {
    id: 'reverse',
    name: 'Reverse',
    code: [
      'prev ← null; current ← head',
      'while current ≠ null',
      '  next ← current.next',
      '  current.next ← prev',
      '  prev ← current; current ← next',
      'head ← prev',
    ],
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      trait: 'In place',
      summary: 'Three pointers rewire every node once. No second list is allocated.',
    },
  },
};

export const STACK_OPS: Record<string, OperationMeta> = {
  push: {
    id: 'push',
    name: 'Push',
    code: ['top ← top + 1', 'items[top] ← value'],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'LIFO',
      summary: 'The new value is written at the end of the array, which is the top.',
    },
  },
  pop: {
    id: 'pop',
    name: 'Pop',
    code: ['if top < 0, underflow', 'value ← items[top]', 'top ← top − 1'],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'LIFO',
      summary: 'Only the top cell is read and then discarded. The rest of the stack stays put.',
    },
  },
  peek: {
    id: 'peek',
    name: 'Peek',
    code: ['if top < 0, underflow', 'return items[top]'],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'LIFO',
      summary: 'Peek reads the top and does not change the size.',
    },
  },
  clear: {
    id: 'clear',
    name: 'Clear',
    code: ['top ← −1'],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'LIFO',
      summary: 'Dropping the array is O(1) from the structure’s point of view.',
    },
  },
};

export const QUEUE_OPS: Record<string, OperationMeta> = {
  enqueue: {
    id: 'enqueue',
    name: 'Enqueue',
    code: [
      'node ← Node(value)',
      'if tail is null, head ← tail ← node',
      'else tail.next ← node; tail ← node',
    ],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'FIFO',
      summary: 'A tail pointer makes the rear insertion constant time. This is the queue BFS uses.',
    },
  },
  dequeue: {
    id: 'dequeue',
    name: 'Dequeue',
    code: [
      'if head is null, underflow',
      'value ← head.value',
      'head ← head.next',
      'if head is null, tail ← null',
    ],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'FIFO',
      summary:
        'The front node is unlinked. If it was the last node, the tail pointer is cleared too.',
    },
  },
  peek: {
    id: 'peek',
    name: 'Peek',
    code: ['if head is null, underflow', 'return head.value'],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'FIFO',
      summary: 'The front value is read and the links stay as they are.',
    },
  },
  clear: {
    id: 'clear',
    name: 'Clear',
    code: ['head ← null; tail ← null'],
    complexity: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
      space: 'O(1)',
      trait: 'FIFO',
      summary: 'Both ends are dropped. The old nodes are no longer reachable.',
    },
  },
};

const bstHeight: ComplexityInfo = {
  best: 'O(1)',
  average: 'O(log n)',
  worst: 'O(n)',
  space: 'O(1)',
  trait: 'Depends on height',
  summary:
    'A balanced tree is logarithmic. A sorted insertion order makes a stick, and every operation becomes linear. h is the height.',
};

export const BST_OPS: Record<string, OperationMeta> = {
  insert: {
    id: 'insert',
    name: 'Insert',
    code: [
      'if root is null, root ← Node(value)',
      'walk from the root',
      'if value is already present, reject it',
      'if value < node go left, else go right',
      'link the new leaf',
    ],
    complexity: bstHeight,
  },
  search: {
    id: 'search',
    name: 'Search',
    code: [
      'current ← root',
      'while current ≠ null',
      '  if value = current, found',
      '  if value < current go left, else go right',
      'not found',
    ],
    complexity: bstHeight,
  },
  deleteValue: {
    id: 'deleteValue',
    name: 'Delete',
    code: [
      'search for the node',
      'if it is missing, stop',
      'no children: unlink the leaf',
      'one child: the child replaces the node',
      'two children: successor ← min(node.right)',
      'copy the successor value onto the node',
      'delete the successor, which has 0 or 1 child',
    ],
    complexity: {
      ...bstHeight,
      summary:
        'The two-child case copies the in-order successor (the smallest value in the right subtree) and then deletes that successor, which cannot have a left child.',
    },
  },
  inorder: traversalMeta('inorder', 'In-order', [
    'if node is null, return',
    'traverse the left subtree',
    'visit node',
    'traverse the right subtree',
  ]),
  preorder: traversalMeta('preorder', 'Pre-order', [
    'if node is null, return',
    'visit node',
    'traverse the left subtree',
    'traverse the right subtree',
  ]),
  postorder: traversalMeta('postorder', 'Post-order', [
    'if node is null, return',
    'traverse the left subtree',
    'traverse the right subtree',
    'visit node',
  ]),
  level: traversalMeta('level', 'Level-order', [
    'queue ← [root]',
    'while queue is not empty',
    'visit dequeue()',
    'enqueue the children',
  ]),
};

function traversalMeta(id: Traversal, name: string, code: string[]): OperationMeta {
  return {
    id,
    name,
    code,
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: id === 'level' ? 'O(n)' : 'O(h)',
      trait: 'Visits every node',
      summary:
        id === 'level'
          ? 'A queue holds the next level. The widest level decides the extra space.'
          : 'Every node is visited once. The call stack is as deep as the tree.',
    },
  };
}

export const STRUCTURES: readonly { id: StructureId; name: string; blurb: string }[] = [
  {
    id: 'list',
    name: 'Singly linked list',
    blurb: 'Nodes know only the next node. Head inserts are instant; the tail is a walk.',
  },
  {
    id: 'stack',
    name: 'Stack',
    blurb: 'Last in, first out. The same shape as the explicit stack inside iterative DFS.',
  },
  {
    id: 'queue',
    name: 'Queue',
    blurb: 'First in, first out, with head and tail pointers. BFS is this structure on a grid.',
  },
  {
    id: 'bst',
    name: 'Binary search tree',
    blurb: 'Left is smaller, right is larger. The cost of every operation is the height.',
  },
];
