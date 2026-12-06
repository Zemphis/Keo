---
id: first-redundant
version: 1
---

# The edge that closes a cycle

When edges arrive one at a time, two moments are often asked about: the **first edge that is redundant** (its endpoints
were already connected, so it closes a cycle), and the **first moment everything is connected**. Union-find answers both
in a single pass, checking each edge as it arrives.

## Redundant edges

An edge `(a, b)` is redundant when `a` and `b` are already in the same group: there is already a path between them, so
adding the edge creates a cycle.

```cpp
for (int i = 0; i < (int)edges.size(); i++) {
    int a = find(edges[i][0]), b = find(edges[i][1]);
    if (a == b) return i;          // first edge closing a cycle
    unite(a, b);
}
return -1;                          // no cycle: the edges form a forest
```

In a graph built from a tree plus one extra edge, this finds that extra edge. It is also exactly the test Kruskal's
algorithm uses to skip edges.

## When does everything become connected?

Keep a counter of groups starting at `n`. Each successful union decrements it. The first time it reaches **1**, every
element is connected; report that edge (or how many edges it took). If the edges run out first, the elements never all
connect.

```cpp
int groups = n;
if (groups == 1) return 0;                   // a single element is connected from the start
for (int i = 0; i < (int)links.size(); i++) {
    if (unite(links[i][0], links[i][1]) && --groups == 1)
        return i + 1;                        // number of links laid so far
}
return -1;
```

Read the problem's indexing carefully: "the index of the edge" (0-based), "after how many links" (1-based count), and the
special case where no link is needed at all.

## Why one pass is enough

Union-find's groups always reflect exactly the edges processed so far, and groups only merge. So the first time a property
holds (an edge inside a group, a single group) is detected the moment it happens, with no need to look back.

## Cost

Nearly $O(1)$ per edge, so $O(n + m)$ overall; BFS after every edge would be $O(m(n + m))$.

> [!question]- Four computers, links laid in order 0-1, 2-3, 0-1, 1-3. After how many links are all four connected? 4. The third link repeats 0-1 and merges nothing; the fourth joins {0, 1} with {2, 3}.

## Key takeaways

- An edge whose endpoints share a root is redundant: it closes a cycle.
- Track a group counter from n; the first time it hits 1, everything is connected.
- Handle the trivial case (one element) and the "never" case explicitly.
- One pass with union-find: nearly $O(n + m)$.
