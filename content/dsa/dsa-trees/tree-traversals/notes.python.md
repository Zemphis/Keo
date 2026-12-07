---
id: tree-traversals
version: 1
---

# Tree traversals in practice

Recursive traversals are three lines each, but interviews also ask for iterative versions (to avoid deep recursion, or
just to check you understand the stack), and Keo's coding problems pass trees in an array form instead of pointers.
This lesson covers both.

## Trees as index arrays

A tree with $n$ nodes can be stored in three parallel lists:

- `vals[i]`: the value of node `i`;
- `left[i]`, `right[i]`: the index of node `i`'s left and right child, or `-1` if there is none.

Node 0 is the root; an empty tree has empty lists. Code reads almost the same as with node objects, with `-1` playing
the role of `None`:

```python
def count_nodes(left: list[int], right: list[int], u: int) -> int:
    if u == -1:
        return 0
    return 1 + count_nodes(left, right, left[u]) + count_nodes(left, right, right[u])
# call: count_nodes(left, right, 0) if left else 0
```

The same layout is how trees are often stored in practice (contiguous memory, no pointers to manage), so it is a useful
habit beyond this app.

## Iterative pre-order

Use an explicit stack. Push the right child **before** the left, so the left is popped (and visited) first:

```python
stack = [0]                     # assumes a non-empty tree
while stack:
    u = stack.pop()
    visit(u)
    if right[u] != -1:
        stack.append(right[u])
    if left[u] != -1:
        stack.append(left[u])
```

## Iterative in-order

Walk left as far as possible, pushing nodes on the way; when you can't go further, pop a node, visit it, then move to its
right child and repeat:

```python
stack = []
u = 0
while u != -1 or stack:
    while u != -1:              # go all the way left
        stack.append(u)
        u = left[u]
    u = stack.pop()
    visit(u)                    # left subtree done
    u = right[u]                # now the right subtree
```

The stack holds exactly the ancestors whose left subtree is in progress, so it never exceeds the height.

## Level order with depths

A queue gives level order; processing `len(q)` nodes per round tells you which level you are on, which is what
"per-level" questions need (the sum, the maximum, the first node of each level):

```python
from collections import deque

level_sums = []
q = deque([0])
while q:
    total = 0
    for _ in range(len(q)):
        u = q.popleft()
        total += vals[u]
        if left[u] != -1:
            q.append(left[u])
        if right[u] != -1:
            q.append(right[u])
    level_sums.append(total)
```

Alternatively, a DFS that carries `depth` as a parameter can update `result[depth]`, growing `result` when it reaches a
new depth. Both are $O(n)$.

> [!tip] Choose by what you need
> Need levels in order or the shallowest something? BFS. Need children's results before the parent's? Post-order DFS.
> Need sorted order from a BST? In-order.

> [!warning] Empty trees
> With index arrays, an empty tree is empty lists, and `vals[0]` does not exist. Check `if not vals:` before pushing
> node 0.

> [!question]- In the iterative pre-order, what happens if you push the left child before the right?
> The right child is popped first, giving node, right, left: a mirror pre-order.

## Key takeaways

- Index arrays (`vals`, `left`, `right`, root 0, `-1` for none) represent trees without pointers.
- Iterative pre-order: stack, push right then left. Iterative in-order: go left pushing, pop, visit, go right.
- Level order uses a queue; `len(q)` per round separates the levels.
- A DFS with a `depth` parameter can also fill per-level results.
- Handle the empty tree before touching node 0.
