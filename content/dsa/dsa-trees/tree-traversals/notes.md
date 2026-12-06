---
id: tree-traversals
version: 1
---

# Tree traversals in practice

Recursive traversals are three lines each, but interviews also ask for iterative versions (to avoid deep recursion, or
just to check you understand the stack), and Keo's coding problems pass trees in an array form instead of pointers.
This lesson covers both.

## Trees as index arrays

A tree with $n$ nodes can be stored in three parallel vectors:

- `vals[i]`: the value of node `i`;
- `left[i]`, `right[i]`: the index of node `i`'s left and right child, or `-1` if there is none.

Node 0 is the root; an empty tree has empty vectors. Code reads almost the same as with pointers, with `-1` playing the
role of `nullptr`:

```cpp
int countNodes(const std::vector<int>& left, const std::vector<int>& right, int u) {
    if (u == -1) return 0;
    return 1 + countNodes(left, right, left[u]) + countNodes(left, right, right[u]);
}
// call: left.empty() ? 0 : countNodes(left, right, 0)
```

The same layout is how trees are often stored in practice (contiguous memory, no pointers to manage), so it is a useful
habit beyond this app.

## Iterative pre-order

Use an explicit stack. Push the right child **before** the left, so the left is popped (and visited) first:

```cpp
std::vector<int> st = {0};                // assumes a non-empty tree
while (!st.empty()) {
    int u = st.back(); st.pop_back();
    visit(u);
    if (right[u] != -1) st.push_back(right[u]);
    if (left[u] != -1) st.push_back(left[u]);
}
```

## Iterative in-order

Walk left as far as possible, pushing nodes on the way; when you can't go further, pop a node, visit it, then move to its
right child and repeat:

```cpp
std::vector<int> st;
int u = 0;
while (u != -1 || !st.empty()) {
    while (u != -1) { st.push_back(u); u = left[u]; }   // go all the way left
    u = st.back(); st.pop_back();
    visit(u);                                              // left subtree done
    u = right[u];                                          // now the right subtree
}
```

The stack holds exactly the ancestors whose left subtree is in progress, so it never exceeds the height.

## Level order with depths

A queue gives level order; processing `q.size()` nodes per round tells you which level you are on, which is what
"per-level" questions need (the sum, the maximum, the first node of each level):

```cpp
std::vector<long long> levelSums;
std::queue<int> q;
q.push(0);
while (!q.empty()) {
    int width = q.size();
    long long sum = 0;
    for (int i = 0; i < width; i++) {
        int u = q.front(); q.pop();
        sum += vals[u];
        if (left[u] != -1) q.push(left[u]);
        if (right[u] != -1) q.push(right[u]);
    }
    levelSums.push_back(sum);
}
```

Alternatively, a DFS that carries `depth` as a parameter can update `result[depth]`, growing `result` when it reaches a
new depth. Both are $O(n)$.

> [!tip] Choose by what you need
> Need levels in order or the shallowest something? BFS. Need children's results before the parent's? Post-order DFS.
> Need sorted order from a BST? In-order.

> [!warning] Empty trees
> With index arrays, an empty tree is empty vectors, and `vals[0]` does not exist. Check `vals.empty()` before pushing
> node 0.

> [!question]- In the iterative pre-order, what happens if you push the left child before the right?
> The right child is popped first, giving node, right, left: a mirror pre-order.

## Key takeaways

- Index arrays (`vals`, `left`, `right`, root 0, `-1` for none) represent trees without pointers.
- Iterative pre-order: stack, push right then left. Iterative in-order: go left pushing, pop, visit, go right.
- Level order uses a queue; `q.size()` per round separates the levels.
- A DFS with a `depth` parameter can also fill per-level results.
- Handle the empty tree before touching node 0.
