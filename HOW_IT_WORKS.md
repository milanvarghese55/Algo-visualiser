# How Algotrace works

This note is the explanation you would give in an internship interview: what the program actually does, why it is shaped this way, and the algorithms it is willing to be quizzed on.

## The trace, then the picture

Every algorithm is a pure function. Sorting takes a `number[]` and returns a `SortTrace`. Pathfinding takes a grid and returns a `PathTrace`. A data-structure operation takes the current structure and returns an `OpTrace`. None of them call `setTimeout`, touch the DOM, or import React.

A trace is a list of steps. Each step holds:

- a full snapshot of the world at that moment (the array and bar roles, or the frontier and visited cells, or the nodes and links)
- the running metrics (comparisons, writes, nodes visited, path cost)
- the pseudocode line that produced the step
- one sentence describing it

Playback is an integer index into that list. Play schedules a timeout that increments the index, and the effect's cleanup clears the timeout, so a pause, a new trace, or an unmount cannot leave a timer behind. Step back, step forward, and the scrubber set the index directly. Because the snapshot is already stored, going backward does not require an inverse operation. The same index always shows the same picture, including after a reload of the trace, because the algorithms do not use `Math.random`. Maze presets take an explicit seeded generator when tests call them.

The cost of that design is memory. Bubble sort on a large array stores thousands of copies of the array. That is the right trade for a teaching tool: the arrays are tiny, and the alternative (a generator that yields frames live) cannot scrub backward unless you store the frames anyway. Precomputing also makes the tests simple. They call the function once and assert on `result`, on the metrics of the last step, and on individual snapshots.

Snapshots are copied when they are recorded. A test mutates step 0's array and checks that step 1 did not change. The UI can render a step without being afraid of aliasing.

## Sorting

`SortRecorder` owns a working array of `{ value, originalIndex }` items. The original index rides along so a stable sort can be tested: after sorting `[2, 1, 2, 2, 0, 1]`, the three 2s must still be original positions 0, then 2, then 3.

- **Bubble sort** swaps adjacent inversions. A `swapped` flag aborts after a clean pass, so a sorted array of length n does n − 1 comparisons and zero writes. A reversed array of length 5 does 10 comparisons and 10 swaps, one per inversion. Equals are not swapped, so it is stable.
- **Insertion sort** holds the key outside the array and shifts strictly larger prefix values right. The scan stops when `a[j] <= key`, so equal keys keep their order. A sorted array does n − 1 comparisons and no moves.
- **Merge sort** copies a run into an auxiliary buffer and writes it back. On a tie it takes the left element, which is what makes it stable. The auxiliary buffer is why the extra space is O(n). Every level of the recursion tree still does Θ(n) work, so the best case is also O(n log n). The recorder counts those copies even when a value lands back in the same slot, because the algorithm really does write them.
- **Quick sort** is Lomuto partition with the last element as the pivot. Values `<= pivot` move into the left region, then the pivot is swapped into its final index and both sides recurse. Choosing the last element is deliberate: a sorted array produces the worst splits, size n − 1 and 0, which is the O(n²) case. Average recursion depth is O(log n), and that is the extra space (the call stack). It is not stable.
- **Heap sort** builds a max-heap in place, then swaps the root into the growing sorted suffix and sifts down. Building the heap is O(n); the n extractions are O(n log n). Extra memory is O(1). Equal keys can pass each other during sifts, so it is not stable.

The bar colors are a single role per index, chosen in priority order: the explicit action (compare, swap, write, pivot), then "already in its final position", then "inside the active subarray", then idle. That is why a finished pivot stays teal while a later partition highlights a different range.

## Pathfinding

The grid is 4-connected: north, east, south, west. Diagonals are off on purpose, because the A* heuristic is Manhattan distance and Manhattan is only the right underestimate for 4-connected movement. An 8-connected grid would want octile distance.

Moving into a normal cell costs 1. Moving into a weighted cell costs 8 (`TERRAIN_WEIGHT`). Start and target are never walls. The cost of a path is the sum of entry costs after the start cell, so a path that only contains the start has cost 0.

- **BFS** uses an index into an array instead of `Array.shift`, so dequeue is O(1). Cells are marked discovered when they are enqueued, which keeps duplicates out of the queue. The picture treats the queue as the frontier and dequeued cells as the closed set. Every edge costs one hop, so weights do not change which path BFS returns. On the corridor used in the tests, the only 4-hop route walks through three weight-8 cells and costs 25. That is the point of the weight tool: BFS is shortest in hops, not in terrain cost.
- **DFS** is an explicit stack. Neighbors are pushed west-to-north so the next pop explores north first. The parent pointer is set on first discovery. That path is a valid route and it is not a shortest path. On a 3×3 grid from the middle of the left edge to the middle of the right edge, BFS takes 2 hops and this DFS tree takes 4, going up and across the top before dropping onto the target.
- **Dijkstra** uses a binary min-heap. A cell can be pushed more than once; a pop whose `g` is worse than the best known distance is stale and ignored. The first time a cell is finalized, its distance is optimal, which is true only because every weight is non-negative. With a binary heap the bound is O((V + E) log V). The same corridor's cheapest route goes around the weights and costs 6.
- **A\*** is the same search with `f = g + h`. `h` is Manhattan distance times the minimum step cost, which is 1. That heuristic is admissible: you need at least Manhattan steps, and each step costs at least 1, so `h` never exceeds the true remaining cost. It is also consistent on this grid, so the first time the target is finalized the path is optimal, and A* does not need to reopen closed cells. If `h` overestimated, A* could return a path that is not cheapest. If `h` is identically 0, A* is Dijkstra.

The path is rebuilt by walking parent pointers from the target back to the start, then reversed. The playback draws that walk cell by cell after the search, which is why path length and path cost stay blank during the search phase and fill in during reconstruction.

If the target is walled off, every algorithm returns `found: false`, an empty path, and cost 0. The tests check this, and they also check Dijkstra and A* against a second implementation that scans for the minimum unsettled distance instead of using a heap. The two agree on random 4×5 grids with walls and weights. BFS hop counts are checked against a separate queue search.

Recursive division draws walls on odd rows or odd columns and leaves a gap on the even passage lattice, so a chamber stays connected when it is split. A short repair then opens a door if an endpoint was sitting on a wall line and the target is not yet reachable. Random walls do the same kind of repair, so the presets in the UI are solvable.

## Data structures

Operations also return traces. The first snapshot is the structure before the edit, and the last snapshot is `result`. The input object is copied before it is edited. Tests `structuredClone` the input, run the operation, and expect the original to be unchanged.

- **Singly linked list.** Inserting at the head is three pointer writes and O(1). Inserting at the tail walks from the head because this list does not keep a tail pointer, so it is O(n). A tail pointer would make that O(1), and it is a fair follow-up question to say so. Reverse uses the classic three pointers, `prev`, `current`, and `next`, and rewires every node once: O(n) time and O(1) extra memory. Delete and search are linear scans. An index past the end does not modify the list; the trace ends on an error step.
- **Stack.** The top is the end of an array, so push and pop are O(1). Pop and peek on an empty stack record an underflow step and return the same empty stack. This is the same shape as the explicit stack inside iterative DFS.
- **Queue.** Nodes are linked, with `head` and `tail`. Enqueue links the tail and moves it. Dequeue unlinks the head, and if that was the last node it also clears the tail. Both are O(1). Using `Array.shift` for dequeue would be O(n), and the complexity card would be wrong. This is the queue BFS is describing.
- **BST.** Insert and search walk left when the value is smaller and right when it is larger. Duplicates are rejected. The cost is O(h). A balanced tree has h = O(log n). Inserting sorted values makes a stick and h = n. Nothing in this project rebalances; an AVL or red-black tree would be the natural next piece.
- **BST delete.**
  - No children: unlink the leaf.
  - One child: that child replaces the node in the parent link.
  - Two children: the in-order successor is the minimum of the right subtree, so it has no left child. Its value is copied onto the deleted node (the picture briefly shows the value twice), then the successor is deleted with the 0-child or 1-child case. The successor's value is the next one in sorted order, so the search-tree ordering survives. Tests cover a leaf, a one-child node, a two-child node, deleting the root, and deleting the only node.
- **Traversals.** In-order is left, visit, right, and on a BST that sequence is the sorted values. Pre-order visits before the children. Post-order visits after. Level-order is a queue, so its extra space is the width of the tree rather than the height. The visit order is stored on each step, which is what the chip row scrubs through.

## Interview questions

**Why record a trace instead of animating inside the algorithm?**
So that pause, step, and scrub are the same mechanism: an index. The algorithm stays testable without a DOM, and rewind does not need inverse swaps. A timer inside the sort would also be easy to leak and would make a step-backward button a second, bug-prone implementation.

**What do you give up?**
Memory linear in the number of steps, and you cannot change the input halfway through a trace without throwing the trace away and computing another one. The pathfinding view does exactly that: painting a wall clears the current trace.

**How do you know a snapshot is safe to render later?**
Each step copies the values, the role array, the frontier, and the node records at the moment it is pushed. Later mutations of the working structure write new objects. A unit test mutates one step and checks the neighbors.

**Bubble sort is O(n²). When is it O(n)?**
When the array is already sorted. The early-exit flag stops after one pass of n − 1 comparisons and no swaps. The implementation is still O(n²) on reversed and random input. The card lists all three.

**Why is your quick sort quadratic on sorted input?**
The pivot is the last element and the partition is Lomuto. On a sorted array every partition peels off one element, so you get n partitions of sizes n, n − 1, …. A random pivot or median-of-three would make that case rare. The worst case is still O(n²) for any fixed pivot rule; randomness only changes the expected case.

**Why is merge sort stable here, and why does it need extra memory?**
The merge takes the left element when the two heads are equal, so equal items keep the order of their original indexes. The auxiliary buffer holds one run while the main array is overwritten, which is Θ(n) extra words. An in-place stable merge exists in theory and is not what this visualizer does.

**Is heap sort stable? What is the cost of building the heap?**
No. Sift-down can reorder equal keys. Building a heap bottom-up is O(n), not O(n log n), because most nodes sit near the leaves and sift a short distance. The n extract-max steps dominate and make the whole sort O(n log n).

**Why doesn't BFS find the cheap path around the weights?**
BFS assumes every edge has the same cost. It returns a path with the fewest edges. On the weighted corridor that path is 4 hops and costs 25, while Dijkstra and A* pay 6 for a longer route. If every weight were 1, the three algorithms that claim optimality would agree with BFS on cost.

**Why is Manhattan admissible here?**
Movement is 4-connected and every step costs at least 1, so the remaining cost is at least the Manhattan distance. Admissible means `h(n) <= true remaining cost`, which is enough for A* to be optimal when it expands the target, provided we finalize a node only once or we handle reopening correctly. Manhattan is also consistent on this grid: the heuristic drops by at most the cost of a step. A consistent heuristic is admissible, and with non-negative weights the first time A* finalizes the target the g-value is optimal.

**What would a bad heuristic do?**
If it overestimates, A* can settle the target before a cheaper path is explored and return the wrong route. If it is huge, the search collapses toward greedy best-first and loses the optimality Dijkstra is paying for. If it is zero, you are running Dijkstra and you expand more of the grid.

**Why can the Dijkstra heap contain the same cell twice?**
Decrease-key on a binary heap is awkward. The code pushes a new entry when a distance improves and ignores a pop whose g does not match the best distance. The first pop of a cell is the best one, because edge weights are non-negative. The extra entries cost memory and some wasted pops; they do not change the answer.

**DFS found the target. Is that path shortest?**
No. The parent pointers form a DFS tree, and the target's path in that tree depends on the order neighbors were pushed. The 3×3 test locks that down: BFS length 2, DFS length 4, same grid, no weights.

**Walk through deleting a BST node with two children.**
Find the node. It has a left and a right child, so it cannot be unlinked without a hole. Take the successor, the leftmost node of the right subtree. That node has no left child. Copy its value onto the deleted node, then delete the successor as a leaf or as a one-child node. In-order traversal of the result is still sorted, and the node count drops by one. The tests use the demo tree and delete 3, whose successor is 4.

**Why is a BST search O(n) in the worst case if textbooks say O(log n)?**
O(log n) is the balanced case. This tree does not rotate. Inserting 1, 2, 3, 4 in order builds a linked list leaning right, and search walks every node. The honest bound is O(h).

**Reverse a singly linked list out loud.**
`prev = null`, `current = head`. While `current` is not null, remember `next`, point `current.next` at `prev`, then advance `prev` and `current`. Finally `head = prev`. Each node is visited once and only three pointers of extra memory are used. Forgetting to save `next` loses the rest of the list.

**Where do these structures show up inside the other tabs?**
BFS is the queue. Iterative DFS is the stack. Dijkstra and A* are a priority queue plus a parent map, which is the same parent-pointer idea the path reconstruction uses. In-order on the BST is the sorted order the sorting tab is computing by other means.

**How is this tested without clicking the UI?**
Vitest calls the pure functions. Sorting checks empty, one element, duplicates, sorted, reversed, negatives, and random arrays against a reference sort, plus stability and the exact bubble and insertion counters. Pathfinding checks the weighted corridor, an unreachable target, start equal to target, the long DFS path, and agreement with an independent scan on random grids. Structures check every listed operation, including all three BST delete shapes and all four traversals, and they check that the caller's structure is not mutated. The UI is a view of those traces. The CI workflow runs lint, Prettier, the typechecker, the tests, and `npm run build`.
