export type HighlightRole =
  'idle' | 'walk' | 'compare' | 'insert' | 'delete' | 'found' | 'visit' | 'error';

export interface OpStep<S> {
  readonly state: S;
  readonly line: number;
  readonly description: string;
  readonly active: readonly number[];
  readonly role: HighlightRole;
  readonly order?: readonly number[];
}

export interface OpTrace<S> {
  readonly steps: readonly OpStep<S>[];
  readonly result: S;
  readonly found?: boolean;
  readonly order?: readonly number[];
  readonly error?: string;
}

export interface LLNode {
  readonly id: number;
  readonly value: number;
  readonly next: number | null;
}

export interface LLState {
  readonly nodes: Readonly<Record<number, LLNode>>;
  readonly head: number | null;
  readonly nextId: number;
}

export interface StackState {
  readonly items: readonly number[];
}

export interface QNode {
  readonly id: number;
  readonly value: number;
  readonly next: number | null;
}

export interface QueueState {
  readonly nodes: Readonly<Record<number, QNode>>;
  readonly head: number | null;
  readonly tail: number | null;
  readonly nextId: number;
}

export interface BSTNode {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

export interface BSTState {
  readonly nodes: Readonly<Record<number, BSTNode>>;
  readonly root: number | null;
  readonly nextId: number;
}

export type Traversal = 'inorder' | 'preorder' | 'postorder' | 'level';

export type StructureId = 'list' | 'stack' | 'queue' | 'bst';

export interface ComplexityInfo {
  readonly best: string;
  readonly average: string;
  readonly worst: string;
  readonly space: string;
  readonly trait: string;
  readonly summary: string;
}

export interface OperationMeta {
  readonly id: string;
  readonly name: string;
  readonly code: readonly string[];
  readonly complexity: ComplexityInfo;
}
