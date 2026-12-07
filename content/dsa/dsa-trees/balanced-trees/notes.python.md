---
id: balanced-trees
version: 1
---

# Balanced trees

A binary search tree is only as fast as it is short. A plain BST can degrade into a chain, making every operation
$O(n)$. **Self-balancing** trees restructure themselves during inserts and deletes so the height stays $O(\log n)$
whatever order the data arrives in. You won't be asked to implement one in a normal interview, but you are expected to
know what they guarantee and how, at the level of their invariants.

## Why balance matters

| Height                           | Search with $n = 10^6$ |
| -------------------------------- | ---------------------- |
| $\log_2 n \approx 20$ (balanced) | about 20 steps         |
| $n - 1$ (chain)                  | up to a million steps  |

Balanced trees trade a little extra work per update for a guarantee: no input can make them slow.

## Rotations

The tool every balanced tree uses is the **rotation**, a local rearrangement of three links that changes the shape but
keeps the BST order. A right rotation around `y` lifts its left child `x` up:

```
      y                x
     / \              / \
    x   C     →      A   y
   / \                  / \
  A   B                B   C
```

The in-order sequence is A x B y C before and after, so it is still a valid BST, but the left side got one level
shorter and the right side one level taller. A rotation is $O(1)$.

```python
def rotate_right(y: TreeNode) -> TreeNode:
    x = y.left
    y.left = x.right   # subtree B moves under y
    x.right = y
    return x           # x is the new root of this subtree
```

## AVL trees

**Invariant**: at every node, the heights of the left and right subtrees differ by at most 1.

After an insert or delete, walk back up the path; where a node's balance becomes ±2, one rotation (or two, for the
"zig-zag" case) restores it. The invariant forces the height to be at most about $1.44 \log_2 n$, so lookups are very
fast. The cost is more rotations on updates.

## Red-black trees

**Invariants** (simplified): every node is red or black; a red node never has a red child; and every path from a node
down to an empty spot passes through the same number of black nodes.

Together these mean the longest path is at most twice the shortest, so the height is at most $2 \log_2(n + 1)$. Fixes
after an update use recolouring plus at most a couple of rotations, which makes updates cheaper than AVL. That is why
most standard libraries, including typical implementations of `std::map` and `std::set`, use red-black trees.

|              | AVL                 | Red-black                      |
| ------------ | ------------------- | ------------------------------ |
| Height bound | about $1.44 \log n$ | about $2 \log n$               |
| Lookups      | slightly faster     | slightly slower                |
| Updates      | more rotations      | fewer rotations                |
| Typical use  | read-heavy indexes  | standard library maps and sets |

## What a balanced-tree set gives you, and Python's substitutes

Languages with a built-in balanced BST (C++'s `std::set`/`std::map`, Java's `TreeSet`/`TreeMap`) offer:

- insert, erase, find: $O(\log n)$ guaranteed;
- iteration in **sorted order**, with cheap minimum and maximum;
- "first value `>= x`" and "first value `> x`" in $O(\log n)$, so predecessor and successor queries are cheap.

Python's standard library has no balanced tree. With a sorted list and `bisect` you get the same queries in
$O(\log n)$, but inserting or removing in the middle shifts items, $O(n)$:

```python
import bisect

s = [10, 20, 30]                          # sorted list standing in for an ordered set
succ = s[bisect.bisect_right(s, 20)]      # 30: successor of 20 (check the index < len(s) first)
pred = s[bisect.bisect_left(s, 20) - 1]   # 10: predecessor (check the index > 0 first)
```

- Duplicates are fine in a sorted list; remove one copy with `del s[bisect.bisect_left(s, x)]` after checking it is
  there.
- When only the smallest (or largest) is needed, a heap (`heapq`) gives $O(\log n)$ inserts and removals; outside
  interviews, `sortedcontainers.SortedList` gives $O(\log n)$ for everything.

> [!tip] When to reach for a set
> "Keep a collection that changes over time and repeatedly ask for its smallest, largest, or the nearest value to x."
> A sorted list can't insert in the middle cheaply; a heap only gives the top; a balanced tree gives all of it in
> $O(\log n)$. In Python, a sorted list with `bisect` is usually fast enough up to about $10^5$ items, because the
> shifting is done by a fast C `memmove`.

> [!question]- Does a rotation change the in-order sequence of the tree?
> No. It only changes which node is the parent of which, so the BST order is preserved.

## Key takeaways

- Balanced BSTs keep height $O(\log n)$ for any insertion order; plain BSTs can degrade to $O(n)$.
- Rotations rearrange three links in $O(1)$ while preserving in-order sequence.
- AVL: subtree heights differ by at most 1 (shorter, more rotations). Red-black: colour rules keep height under
  $2 \log n$ (fewer rotations; used by C++'s `std::map` and Java's `TreeMap`).
- Python has no built-in balanced tree: use a sorted list with `bisect` (fast queries, $O(n)$ inserts) or a heap.
