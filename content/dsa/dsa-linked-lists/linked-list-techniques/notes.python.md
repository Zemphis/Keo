---
id: linked-list-techniques
version: 1
---

# Linked list techniques

Most linked list interview questions are built from a handful of moves: reversing (all or part of a list), merging,
splitting, measuring distances with two pointers, and recursion. Once these are automatic, a "hard" list problem is
usually two or three of them in a row. All examples use this node type:

```python
class ListNode:
    def __init__(self, val: int, next: "ListNode | None" = None):
        self.val = val
        self.next = next
```

## Merging two sorted lists

Keep a dummy head and a `tail` reference; repeatedly attach the smaller front node, then attach whatever remains.

```python
def merge(a: ListNode | None, b: ListNode | None) -> ListNode | None:
    dummy = ListNode(0)
    tail = dummy
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b  # one list is exhausted; append the other
    return dummy.next
```

No new nodes are created: merging relinks existing nodes in $O(n + m)$ time and $O(1)$ space. Using `<=` keeps equal
values from `a` first, which makes the merge stable.

## Splitting in half

To split a list (for example, for merge sort on a list), find the node before the middle with fast/slow pointers, then
cut:

```python
slow, fast = head, head.next
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next
second = slow.next
slow.next = None  # first half ends here
```

Starting `fast` at `head.next` makes `slow` stop at the end of the first half, so for an even length both halves are
equal.

## Reversing a sublist

To reverse positions `left..right` (1-based): walk a pointer `before` to the node just before `left`, reverse the next
`right - left + 1` nodes with the usual three-pointer loop, then reconnect both ends. A dummy head handles
`left == 1`. The common bug is forgetting to reattach the end of the reversed piece to the node after `right`.

## The k-th node from the end

Move a `lead` pointer k steps ahead, then move `lead` and `trail` together until `lead` falls off the end. `trail` is
then k nodes from the end. One pass, no length computation:

```python
lead = trail = head
for _ in range(k):
    lead = lead.next  # assumes the list has at least k nodes
while lead:
    lead = lead.next
    trail = trail.next
# trail is the k-th node from the end
```

## Where two lists intersect

Two singly linked lists may merge into a shared tail (a Y shape). Walk pointer `p` through A then B, and `q` through B
then A. Both travel `lenA + lenB` steps, so they arrive at the shared node at the same time (or both reach `None`
together when there is none). This avoids computing lengths explicitly.

## Deleting a node you only point to

Given only a reference to a node that is not the tail (and no head), you can't fix the previous node's `next`. Instead,
copy the next node's value into this node and delete the next node:

```python
node.val = node.next.val
node.next = node.next.next
```

It works, but the node object that "disappears" is the next one, which matters if other code holds references to it.

## Recursion on lists

A list is a node followed by a smaller list, so recursion fits naturally: reverse the rest, then attach the current
node at its end.

```python
def reverse_rec(head: ListNode | None) -> ListNode | None:
    if not head or not head.next:
        return head
    new_head = reverse_rec(head.next)
    head.next.next = head  # the node after head now points back to it
    head.next = None
    return new_head
```

Recursion uses one stack frame per node: $O(n)$ space, and a list longer than Python's recursion limit (1,000 frames
by default) raises `RecursionError`. Prefer the iterative version when the list may be long.

> [!tip] Draw it
> Draw three or four boxes and arrows and update them by hand for one iteration before writing linking code. Most
> bugs are an assignment done in the wrong order.

## Key takeaways

- Merge sorted lists with a dummy head and a tail reference; append the leftover list at the end.
- Split with fast/slow pointers (start `fast` at `head.next`) and cut with `slow.next = None`.
- k-th from the end: move one pointer k ahead, then move both.
- Intersecting lists: switch each pointer to the other list's head when it reaches the end.
- Recursive list code costs $O(n)$ stack; iterative versions are safer for long lists.
