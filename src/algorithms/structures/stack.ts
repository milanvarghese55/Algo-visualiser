import type { HighlightRole, OpStep, OpTrace, StackState } from './types';

export function emptyStack(): StackState {
  return { items: [] };
}

export function stackFrom(values: readonly number[]): StackState {
  return { items: [...values] };
}

function snap(
  state: StackState,
  line: number,
  description: string,
  active: readonly number[],
  role: HighlightRole,
): OpStep<StackState> {
  return { state: { items: [...state.items] }, line, description, active: [...active], role };
}

export function push(state: StackState, value: number): OpTrace<StackState> {
  const next: StackState = { items: [...state.items, value] };
  return {
    steps: [
      snap(state, 1, `Push ${value}. The new element becomes the top.`, [], 'idle'),
      snap(
        next,
        2,
        `${value} is the top. Push is O(1) at the end of the array.`,
        [next.items.length - 1],
        'insert',
      ),
    ],
    result: { items: [...next.items] },
  };
}

export function pop(state: StackState): OpTrace<StackState> {
  if (state.items.length === 0) {
    return {
      steps: [snap(state, 1, 'Stack underflow: pop on an empty stack does nothing.', [], 'error')],
      result: { items: [] },
      error: 'underflow',
    };
  }
  const topIndex = state.items.length - 1;
  const value = state.items[topIndex];
  const next: StackState = { items: state.items.slice(0, -1) };
  const top = next.items.length - 1;
  return {
    steps: [
      snap(state, 2, `Pop ${value} from the top.`, [topIndex], 'delete'),
      snap(
        next,
        3,
        next.items.length === 0 ? 'The stack is now empty.' : `The new top is ${next.items[top]}.`,
        next.items.length === 0 ? [] : [top],
        'delete',
      ),
    ],
    result: { items: [...next.items] },
  };
}

export function peekStack(state: StackState): OpTrace<StackState> {
  if (state.items.length === 0) {
    return {
      steps: [snap(state, 1, 'The stack is empty, so peek has nothing to read.', [], 'error')],
      result: { items: [] },
      error: 'underflow',
    };
  }
  const top = state.items.length - 1;
  return {
    steps: [
      snap(
        state,
        2,
        `Peek reads ${state.items[top]} without removing it. Peek is O(1).`,
        [top],
        'found',
      ),
    ],
    result: { items: [...state.items] },
  };
}

export function clearStack(state: StackState): OpTrace<StackState> {
  const next: StackState = { items: [] };
  return {
    steps: [
      snap(
        state,
        1,
        state.items.length === 0 ? 'The stack is already empty.' : 'Drop every element.',
        [],
        'delete',
      ),
      snap(next, 1, 'The stack is empty.', [], 'idle'),
    ],
    result: next,
  };
}
