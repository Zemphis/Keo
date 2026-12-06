---
id: level-order
version: 1
---

# Level-order problems

Some tree questions are about **levels**: everything at the same depth. The sum of each level, the leftmost node of each
level, the widest level, which nodes are cousins. Breadth-first search visits nodes level by level, so these questions
become a loop over rounds.

## BFS by rounds

```cpp
std::queue<int> q;
if (!vals.empty()) q.push(0);
int depth = 0;
while (!q.empty()) {
    int width = q.size();                 // exactly the nodes on this level
    for (int i = 0; i < width; i++) {
        int u = q.front(); q.pop();
        // ... use u, knowing it is on level `depth` ...
        if (left[u] != -1) q.push(left[u]);
        if (right[u] != -1) q.push(right[u]);
    }
    depth++;                              // a level is complete
}
```

Taking `width = q.size()` before the inner loop is what separates levels: the children pushed during the loop belong to the
next round.

## Per-level aggregates

Inside a round you can compute anything about that level: its sum, maximum, the first or last node popped (leftmost or
rightmost), or the number of nodes. Initialise per-level accumulators at the start of each round.

## Facts about parents

Some level questions involve **who the parent is**. Cousins are nodes on the same level with **different** parents;
siblings share a parent. Two ways to handle it:

- push `(node, parent)` pairs into the queue;
- or count from the parent's side: when processing a node, you know which children it contributes to the next level.

Counting pairs on a level is a combinatorics step: a level with `c` nodes has $\binom{c}{2}$ pairs; subtract the sibling
pairs (one for every node that has two children) to get the cousin pairs.

## DFS alternative

A DFS that carries `depth` can update `result[depth]` (growing the vector when a new depth appears). It visits levels in a
different order but produces the same per-level answers, and is sometimes shorter to write. BFS is the natural fit when
you need levels **in order** or want to stop at the first level meeting a condition.

## Width and memory

The queue holds at most one full level plus part of the next, up to about $n/2$ nodes for a complete tree. Time is $O(n)$.

> [!question]- A level has 4 nodes: two siblings from one parent and two from another. How many cousin pairs?
> $\binom{4}{2} - 2 = 4$: each node of one pair with each node of the other.

## Key takeaways

- BFS by rounds: record `q.size()` and process that many nodes per level.
- Compute per-level aggregates inside each round; reset them at the start of a round.
- Track parents with `(node, parent)` pairs, or count from the parent's side.
- Cousin pairs on a level = $\binom{c}{2}$ minus sibling pairs.
- DFS with a depth parameter is an alternative; BFS is natural when levels must come in order.
