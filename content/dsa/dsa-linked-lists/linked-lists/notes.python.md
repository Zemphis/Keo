---
id: linked-lists
version: 1
---

# Linked lists

A linked list stores each element in its own **node**, and each node refers to the next one. Unlike an array, the
nodes can be anywhere in memory. That makes inserting and deleting cheap once you are at the right place, but finding
the right place slow. Linked lists are a favourite interview topic because they test careful handling of references.

## Singly and doubly linked

```python
class ListNode:
    def __init__(self, val: int, next: "ListNode | None" = None):
        self.val = val
        self.next = next
```

A **singly** linked list has only `next`; the list is reached through a `head` reference and ends at `None`. A
**doubly** linked list also has `prev`, so you can walk backwards and remove a node knowing only that node. Python's
`collections.deque` is built from linked blocks, but it doesn't expose its nodes, so interview problems define their
own node class like the one above.

## Basic operations

**Traversal** follows `next` until `None`:

```python
cur = head
while cur:
    print(cur.val, end=" ")
    cur = cur.next
```

**Insert after a node** `p`: link the new node to `p.next` first, then point `p` at it.

```python
node = ListNode(x)
node.next = p.next
p.next = node
# or in one line: p.next = ListNode(x, p.next)
```

Doing these two lines in the other order loses the rest of the list.

**Delete the node after** `p`: `p.next = p.next.next`. Python frees the removed node once nothing refers to it.

## Dummy head nodes

Inserting or deleting at the **front** usually needs special cases because there is no previous node. A **dummy**
(sentinel) node placed before the head removes them:

```python
dummy = ListNode(0, head)
prev = dummy
while prev.next:
    if prev.next.val == target:
        prev.next = prev.next.next  # works for the head too
    else:
        prev = prev.next
head = dummy.next
```

## Reversing a list

Reversal is the single most asked list operation. Walk the list, turning each `next` reference around, with three
variables:

```python
def reverse(head: ListNode | None) -> ListNode | None:
    prev = None
    while head:
        nxt = head.next   # save the rest
        head.next = prev  # turn this reference around
        prev = head       # step forward
        head = nxt
    return prev           # the old tail is the new head
```

(Python's tuple assignment can do the three moves at once, `head.next, prev, head = prev, head, head.next`, but the
order of the targets matters, so the explicit version is safer in an interview.)

## Fast and slow pointers

Two pointers moving at different speeds answer questions in one pass with $O(1)$ space:

- **Middle node**: `slow` moves one step, `fast` two; when `fast` reaches the end, `slow` is in the middle.
- **Cycle detection** (Floyd): if the list has a cycle, `fast` eventually laps `slow` and they meet; if `fast` reaches
  `None`, there is no cycle.

```python
def has_cycle(head: ListNode | None) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:  # the same node object
            return True
    return False
```

## Linked lists versus arrays

| Operation                         | Array / list        | Linked list             |
| --------------------------------- | ------------------- | ----------------------- |
| Access the k-th element           | $O(1)$              | $O(k)$                  |
| Insert/delete at a known position | $O(n)$ (shift)      | $O(1)$                  |
| Insert at the front               | $O(n)$              | $O(1)$                  |
| Memory                            | contiguous, compact | a whole object per node |

In practice, Python lists are usually faster even where linked lists win on paper: every node is a separate Python
object, which costs memory and time to follow. Linked lists shine when you hold references to nodes and splice them
around, as in an LRU cache (Python's `collections.OrderedDict` is built this way).

> [!question]- In `has_cycle`, why check both `fast` and `fast.next`?
> `fast` moves two steps, so either of those could be `None`. Reading `fast.next.next` when `fast.next` is `None`
> raises `AttributeError: 'NoneType' object has no attribute 'next'`.

## Key takeaways

- Nodes hold a value and a `next` reference (plus `prev` if doubly linked); the list ends at `None`.
- When relinking, connect the new node to the rest of the list before redirecting the previous node.
- A dummy head removes the special cases for the first node.
- Reverse with `prev`, `head`, `nxt`; find the middle and cycles with fast/slow pointers (compare nodes with `is`).
- Lists give $O(1)$ insertion at a known spot but $O(k)$ access and a lot of per-node overhead.
