---
id: binary-trees
version: 1
---

# Binary trees

Trees are the most common data structure in interview questions after arrays and hash maps. A **binary tree** is a set
of nodes where each node has at most two children, a left and a right, and every node except the root has exactly one
parent. Almost every tree problem is solved by thinking recursively: a tree is a root plus two smaller trees.

## Vocabulary

```cpp
struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {}
};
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

```cpp
void preorder(TreeNode* t)  { if (!t) return; visit(t); preorder(t->left); preorder(t->right); }
void inorder(TreeNode* t)   { if (!t) return; inorder(t->left); visit(t); inorder(t->right); }
void postorder(TreeNode* t) { if (!t) return; postorder(t->left); postorder(t->right); visit(t); }
```

For the tree with root 1, left child 2 (which has children 4 and 5) and right child 3:

| Order                          | Sequence  | Typical use                                                                       |
| ------------------------------ | --------- | --------------------------------------------------------------------------------- |
| Pre-order (node, left, right)  | 1 2 4 5 3 | copying or serialising a tree                                                     |
| In-order (left, node, right)   | 4 2 5 1 3 | sorted order in a binary search tree                                              |
| Post-order (left, right, node) | 4 5 2 3 1 | anything that needs the children's results first (sizes, heights, freeing memory) |

Each visits every node once: $O(n)$ time and $O(h)$ stack space, where $h$ is the height.

## Level-order traversal

Breadth-first: visit the tree level by level using a queue. Processing `q.size()` nodes per round separates the levels:

```cpp
std::queue<TreeNode*> q;
if (root) q.push(root);
while (!q.empty()) {
    int width = q.size();               // nodes on this level
    for (int i = 0; i < width; i++) {
        TreeNode* t = q.front(); q.pop();
        visit(t);
        if (t->left) q.push(t->left);
        if (t->right) q.push(t->right);
    }
    // a level just finished
}
```

## Thinking recursively

Most tree questions have the form "compute something for the whole tree" and the answer is: compute it for the left
subtree, compute it for the right subtree, combine, and handle the empty tree as the base case.

```cpp
int height(TreeNode* t) {               // in edges; the empty tree has height -1
    if (!t) return -1;
    return 1 + std::max(height(t->left), height(t->right));
}

int countNodes(TreeNode* t) {
    if (!t) return 0;
    return 1 + countNodes(t->left) + countNodes(t->right);
}
```

> [!tip] Trust the subtrees
> Don't trace the whole recursion. Assume the calls on `t->left` and `t->right` return correct answers and only ask
> how to combine them with `t->val`.

> [!warning] Recursion depth
> On a degenerate tree, height is $n - 1$, so recursion goes $n$ deep. For very deep trees (hundreds of thousands of
> nodes in a chain) prefer an iterative traversal with an explicit stack.

> [!question]- What is the maximum number of nodes in a binary tree of height 3 (in edges)?
> $2^4 - 1 = 15$: levels of 1, 2, 4 and 8 nodes.

## Key takeaways

- Each node has at most two children; depth counts edges from the root, height is the largest depth.
- Pre-order, in-order and post-order differ in when the node is visited; all are $O(n)$ time, $O(h)$ space.
- Level order uses a queue; process `q.size()` nodes per round to separate levels.
- Solve tree problems recursively: combine the answers of the two subtrees, with the empty tree as the base case.
- A balanced tree has height $O(\log n)$; a chain has height $n - 1$.
