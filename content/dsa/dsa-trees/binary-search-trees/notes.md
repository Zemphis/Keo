---
id: binary-search-trees
version: 1
---

# Binary search trees

A binary search tree (BST) is a binary tree that keeps its values in order, so you can search it the way binary search
searches a sorted array, while still inserting and deleting cheaply. It is the structure behind `std::set` and
`std::map`.

## The BST property

For **every** node: all values in its left subtree are smaller than the node's value, and all values in its right
subtree are larger. (Duplicates need a convention, such as "equal goes right", or a count per node.)

The property is about whole subtrees, not just direct children. In this tree, 6 is the right child of 4 and larger than
it, but it sits in the **left** subtree of 5, so the tree is **not** a BST:

```
    5
   / \
  4   8
   \
    6
```

## Searching and inserting

At each node, compare and go left or right; you never need to look at the other side.

```cpp
TreeNode* search(TreeNode* t, int x) {
    while (t && t->val != x)
        t = (x < t->val) ? t->left : t->right;
    return t;                               // nullptr if absent
}

TreeNode* insert(TreeNode* t, int x) {
    if (!t) return new TreeNode(x);         // empty spot found
    if (x < t->val) t->left = insert(t->left, x);
    else if (x > t->val) t->right = insert(t->right, x);
    return t;                               // duplicates ignored
}
```

Both take $O(h)$ time, where $h$ is the height.

## Deleting

Three cases for the node to delete:

1. **Leaf**: remove it.
2. **One child**: replace the node with its child.
3. **Two children**: copy in the value of its **in-order successor** (the smallest value in the right subtree, found by
   going right once then left as far as possible), then delete that successor from the right subtree. The successor
   has no left child, so its deletion is case 1 or 2.

## In-order traversal gives sorted order

Visiting left subtree, node, right subtree on a BST lists the values in increasing order. This makes many questions
easy: the k-th smallest value is the k-th visited node, and a tree is a valid BST exactly when its in-order sequence is
strictly increasing.

## Validating a BST

Checking only that each child is on the correct side of its parent is the classic bug: the tree above passes that check.
Instead, pass down the range each subtree must stay within:

```cpp
bool valid(TreeNode* t, long long lo, long long hi) {      // all values must be in (lo, hi)
    if (!t) return true;
    if (t->val <= lo || t->val >= hi) return false;
    return valid(t->left, lo, t->val) && valid(t->right, t->val, hi);
}
// call: valid(root, LLONG_MIN, LLONG_MAX)
```

Going left tightens the upper bound; going right tightens the lower bound. `long long` bounds avoid trouble when node
values are `INT_MIN` or `INT_MAX`.

## Balanced versus degenerate

Everything costs $O(h)$. If values arrive in random order, $h$ is $O(\log n)$ on average. If they arrive **sorted**,
each new value goes to the right of the last, and the tree becomes a chain with $h = n - 1$: every operation is $O(n)$,
no better than a list. Self-balancing trees (next lesson) fix this by restructuring as they go.

## std::set and std::map

`std::set` and `std::map` are balanced BSTs (usually red-black trees), so insert, erase and find are $O(\log n)$
guaranteed, iteration is in sorted order, and `lower_bound`/`upper_bound` find neighbours of a value.

```cpp
std::set<int> s = {10, 20, 30};
auto it = s.lower_bound(15);   // points to 20: the first value >= 15
```

Choose them over `unordered_set`/`unordered_map` when you need order: smallest, largest, predecessor, successor, or
ranges.

> [!question]- What is the in-order successor of the root in the tree 5 → (3, 9 → (7, 12))?
> 7: go right once (to 9), then left as far as possible.

## Key takeaways

- BST property: everything in the left subtree is smaller, everything in the right subtree larger, at every node.
- Search, insert and delete walk one path: $O(h)$.
- Deleting a node with two children replaces it with its in-order successor.
- In-order traversal is sorted; validate with min/max bounds, not parent-child comparisons.
- Sorted insertions create a chain ($O(n)$ operations); `std::set`/`std::map` are balanced and guarantee $O(\log n)$.
