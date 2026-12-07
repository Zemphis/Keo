---
id: binary-search-trees
version: 1
---

# Binary search trees

A binary search tree (BST) is a binary tree that keeps its values in order, so you can search it the way binary search
searches a sorted array, while still inserting and deleting cheaply. It is the structure behind ordered sets and
maps in many languages (C++'s `std::set` and `std::map`, Java's `TreeMap`).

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

```python
def search(t: TreeNode | None, x: int) -> TreeNode | None:
    while t and t.val != x:
        t = t.left if x < t.val else t.right
    return t                                # None if absent


def insert(t: TreeNode | None, x: int) -> TreeNode:
    if not t:
        return TreeNode(x)                  # empty spot found
    if x < t.val:
        t.left = insert(t.left, x)
    elif x > t.val:
        t.right = insert(t.right, x)
    return t                                # duplicates ignored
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

```python
def valid(t: TreeNode | None, lo: float, hi: float) -> bool:   # all values must be in (lo, hi)
    if not t:
        return True
    if not (lo < t.val < hi):
        return False
    return valid(t.left, lo, t.val) and valid(t.right, t.val, hi)
# call: valid(root, float("-inf"), float("inf"))
```

Going left tightens the upper bound; going right tightens the lower bound. Starting with `float("-inf")` and `float("inf")`
means no real value is ever rejected by the initial bounds.

## Balanced versus degenerate

Everything costs $O(h)$. If values arrive in random order, $h$ is $O(\log n)$ on average. If they arrive **sorted**,
each new value goes to the right of the last, and the tree becomes a chain with $h = n - 1$: every operation is $O(n)$,
no better than a list. Self-balancing trees (next lesson) fix this by restructuring as they go.

## Ordered sets in Python

Python has no balanced BST in the standard library: `set` and `dict` are hash tables with no sorted order. C++'s
`std::set`/`std::map` and Java's `TreeMap` are balanced BSTs with $O(\log n)$ insert, erase, find and "next value
after x" queries. In Python you usually substitute:

- a **sorted list with `bisect`**: $O(\log n)$ queries, $O(n)$ inserts (fine when inserts are rare or $n$ is moderate);
- a **heap** (`heapq`) when you only need the smallest item;
- the third-party `sortedcontainers.SortedList` (outside interviews), which gives $O(\log n)$ for both.

```python
import bisect

s = [10, 20, 30]                       # a sorted list standing in for an ordered set
i = bisect.bisect_left(s, 15)          # 1: s[i] == 20, the first value >= 15
bisect.insort(s, 25)                   # insert keeping order: O(log n) search, O(n) shift
```

Reach for one of these instead of a `set` or `dict` when you need order: smallest, largest, predecessor, successor, or
ranges.

> [!question]- What is the in-order successor of the root in the tree 5 → (3, 9 → (7, 12))?
> 7: go right once (to 9), then left as far as possible.

## Key takeaways

- BST property: everything in the left subtree is smaller, everything in the right subtree larger, at every node.
- Search, insert and delete walk one path: $O(h)$.
- Deleting a node with two children replaces it with its in-order successor.
- In-order traversal is sorted; validate with min/max bounds, not parent-child comparisons.
- Sorted insertions create a chain ($O(n)$ operations); balanced trees guarantee $O(\log n)$. Python has none built in:
  use a sorted list with `bisect`, or a heap.
