---
id: union-find
version: 1
---

# Union-find

Some graph questions arrive as a stream of edges: "connect these two", "are these two connected now?" Rerunning BFS
after every edge would cost $O(V + E)$ each time. **Union-find** (also called disjoint-set union, DSU) maintains the
connected groups as edges arrive, answering each query in nearly constant time.

## The idea

Every element points to a **parent**; following parents leads to the **root**, which represents the whole group. Two
elements are in the same group exactly when they have the same root.

- `find(x)`: follow parents to the root.
- `unite(a, b)`: find both roots; if different, make one root point to the other.

```python
class DSU:
    def __init__(self, n: int):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x: int) -> int:
        parent = self.parent
        while parent[x] != x:
            parent[x] = parent[parent[x]]   # path halving: skip a level as we go
            x = parent[x]
        return x

    def unite(self, a: int, b: int) -> bool:
        a, b = self.find(a), self.find(b)
        if a == b:                          # already in the same group
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a                  # attach the smaller tree under the larger
        self.size[a] += self.size[b]
        return True
```

## The two optimisations

Without care, the parent links can form a long chain and `find` becomes $O(n)$.

- **Union by size (or rank)**: always attach the smaller tree under the larger. A tree's height then grows only when
  its size at least doubles, so heights stay $O(\log n)$.
- **Path compression**: while finding a root, point the visited nodes closer to it (fully at the root, or every other
  node as in path halving above). Later finds on those nodes are almost immediate.

Together they make every operation run in $O(\alpha(n))$ amortized, where $\alpha$ is the inverse Ackermann function:
at most 4 for any input size that fits in the universe. Treat it as constant.

## Common uses

- **Connectivity with incremental edges**: number of groups after each connection (start at $n$, subtract one on every
  successful `unite`).
- **Cycle detection in undirected graphs**: an edge whose endpoints already share a root closes a cycle.
- **Kruskal's minimum spanning tree**: add edges in order of weight, skipping those that would close a cycle.
- **Grouping by shared attributes**: accounts that share an email, pixels of the same region, equations like `a == b`.

Union-find only merges; it can't split groups. If edges are deleted, process deletions in reverse (as additions) or use
another method.

> [!tip] Count groups as you go
> Keep a `groups` counter initialised to $n$ and decrement it when `unite` returns `true`. Then "how many groups now?"
> is $O(1)$.

> [!question]- Why must `unite` call `find` on both elements before linking?
> Only roots may be relinked. Linking a non-root would detach it from its own group and corrupt the structure.

## Key takeaways

- Each group is a tree; its root represents it. `find` follows parents, `unite` links two roots.
- Union by size keeps trees shallow; path compression flattens them during finds.
- With both, operations are $O(\alpha(n))$ amortized, effectively constant.
- `unite` returning `false` means the edge closes a cycle; count groups by decrementing on successful unions.
- Union-find handles merging only, not deleting edges.
