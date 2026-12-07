---
id: binary-trees
version: 1
---

# Binary trees

Trees are the most common data structure in interview questions after arrays and hash maps. A **binary tree** is a set
of nodes where each node has at most two children, a left and a right, and every node except the root has exactly one
parent. Almost every tree problem is solved by thinking recursively: a tree is a root plus two smaller trees.

## Vocabulary

```python
class TreeNode:
    def __init__(self, val: int, left: "TreeNode | None" = None, right: "TreeNode | None" = None):
        self.val = val
        self.left = left
        self.right = right
```

- **Root**: the top node, with no parent. **Leaf**: a node with no children.
- **Subtree**: a node together with all its descendants.
- **Depth** of a node: number of edges from the root to it (the root has depth 0).
- **Height** of a tree: the largest depth of any node, or the number of edges on the longest root-to-leaf path. (Some
  sources count nodes instead of edges; say which you mean.)
- **Level**: all nodes at the same depth.

Shapes worth knowing:

- **Full**: every node has 0 or 2 children.
- **Complete**: every level is full except possibly the last, which is filled from the left. Heaps are complete trees.
- **Perfect**: every level is full; a perfect tree of height $h$ has $2^{h+1} - 1$ nodes.
- **Balanced**: height $O(\log n)$. A **degenerate** tree is a chain with height $n - 1$.

## Depth-first traversals

The three classic orders differ only in **when** the node itself is visited relative to its subtrees:

```python
def preorder(t):
    if t:
        visit(t); preorder(t.left); preorder(t.right)

def inorder(t):
    if t:
        inorder(t.left); visit(t); inorder(t.right)

def postorder(t):
    if t:
        postorder(t.left); postorder(t.right); visit(t)
```

For the tree with root 1, left child 2 (which has children 4 and 5) and right child 3:

| Order                          | Sequence  | Typical use                                                                       |
| ------------------------------ | --------- | --------------------------------------------------------------------------------- |
| Pre-order (node, left, right)  | 1 2 4 5 3 | copying or serialising a tree                                                     |
| In-order (left, node, right)   | 4 2 5 1 3 | sorted order in a binary search tree                                              |
| Post-order (left, right, node) | 4 5 2 3 1 | anything that needs the children's results first (sizes, heights, freeing memory) |

Each visits every node once: $O(n)$ time and $O(h)$ stack space, where $h$ is the height.

## Level-order traversal

Breadth-first: visit the tree level by level using a queue. Processing `len(q)` nodes per round separates the levels:

```python
from collections import deque

q = deque([root] if root else [])
while q:
    for _ in range(len(q)):        # nodes on this level (len is read once, up front)
        t = q.popleft()
        visit(t)
        if t.left:
            q.append(t.left)
        if t.right:
            q.append(t.right)
    # a level just finished
```

## Thinking recursively

Most tree questions have the form "compute something for the whole tree" and the answer is: compute it for the left
subtree, compute it for the right subtree, combine, and handle the empty tree as the base case.

```python
def height(t: TreeNode | None) -> int:   # in edges; the empty tree has height -1
    if not t:
        return -1
    return 1 + max(height(t.left), height(t.right))


def count_nodes(t: TreeNode | None) -> int:
    if not t:
        return 0
    return 1 + count_nodes(t.left) + count_nodes(t.right)
```

> [!tip] Trust the subtrees
> Don't trace the whole recursion. Assume the calls on `t.left` and `t.right` return correct answers and only ask
> how to combine them with `t.val`.

> [!warning] Recursion depth
> On a degenerate tree, height is $n - 1$, so recursion goes $n$ deep, and Python stops at 1,000 frames by default
> (`RecursionError`). For deep trees, raise the limit with `sys.setrecursionlimit` or, better, use an iterative
> traversal with an explicit stack.

> [!question]- What is the maximum number of nodes in a binary tree of height 3 (in edges)?
> $2^4 - 1 = 15$: levels of 1, 2, 4 and 8 nodes.

## Key takeaways

- Each node has at most two children; depth counts edges from the root, height is the largest depth.
- Pre-order, in-order and post-order differ in when the node is visited; all are $O(n)$ time, $O(h)$ space.
- Level order uses a queue; process `len(q)` nodes per round to separate levels.
- Solve tree problems recursively: combine the answers of the two subtrees, with the empty tree as the base case.
- A balanced tree has height $O(\log n)$; a chain has height $n - 1$.
