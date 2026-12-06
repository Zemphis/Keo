---
id: linked-lists
version: 1
---

# Linked lists

A linked list stores each element in its own **node**, and each node points to the next one. Unlike an array, the
nodes can be anywhere in memory. That makes inserting and deleting cheap once you are at the right place, but finding
the right place slow. Linked lists are a favourite interview topic because they test careful pointer handling.

## Singly and doubly linked

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int v) : val(v), next(nullptr) {}
};
```

A **singly** linked list has only `next`; the list is reached through a `head` pointer and ends at `nullptr`. A
**doubly** linked list also has `prev`, so you can walk backwards and remove a node knowing only that node.
`std::list` is a doubly linked list; `std::forward_list` is singly linked.

## Basic operations

**Traversal** follows `next` until `nullptr`:

```cpp
for (ListNode* cur = head; cur != nullptr; cur = cur->next)
    std::cout << cur->val << ' ';
```

**Insert after a node** `p`: link the new node to `p->next` first, then point `p` at it.

```cpp
ListNode* node = new ListNode(x);
node->next = p->next;
p->next = node;
```

Doing these two lines in the other order loses the rest of the list.

**Delete the node after** `p`: `p->next = p->next->next;` (then free the removed node if you own it).

## Dummy head nodes

Inserting or deleting at the **front** usually needs special cases because there is no previous node. A **dummy**
(sentinel) node placed before the head removes them:

```cpp
ListNode dummy(0);
dummy.next = head;
ListNode* prev = &dummy;
while (prev->next) {
    if (prev->next->val == target) prev->next = prev->next->next;  // works for the head too
    else prev = prev->next;
}
head = dummy.next;
```

## Reversing a list

Reversal is the single most asked list operation. Walk the list, turning each `next` pointer around, with three
pointers:

```cpp
ListNode* reverse(ListNode* head) {
    ListNode* prev = nullptr;
    while (head) {
        ListNode* next = head->next;   // save the rest
        head->next = prev;             // turn this pointer around
        prev = head;                   // step forward
        head = next;
    }
    return prev;                       // the old tail is the new head
}
```

## Fast and slow pointers

Two pointers moving at different speeds answer questions in one pass with $O(1)$ space:

- **Middle node**: `slow` moves one step, `fast` two; when `fast` reaches the end, `slow` is in the middle.
- **Cycle detection** (Floyd): if the list has a cycle, `fast` eventually laps `slow` and they meet; if `fast` reaches
  `nullptr`, there is no cycle.

```cpp
bool hasCycle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) return true;
    }
    return false;
}
```

## Linked lists versus arrays

| Operation                         | Array / vector      | Linked list                   |
| --------------------------------- | ------------------- | ----------------------------- |
| Access the k-th element           | $O(1)$              | $O(k)$                        |
| Insert/delete at a known position | $O(n)$ (shift)      | $O(1)$                        |
| Insert at the front               | $O(n)$              | $O(1)$                        |
| Memory                            | contiguous, compact | a pointer per node, scattered |

In practice, arrays are often faster even where lists win on paper: contiguous memory works with the CPU cache, while
following pointers to scattered nodes causes cache misses. Linked lists shine when you hold pointers (or iterators) to
nodes and splice them around, as in an LRU cache.

> [!question]- In `hasCycle`, why check both `fast` and `fast->next`?
> `fast` moves two steps, so either of those could be `nullptr`. Dereferencing `fast->next->next` with a null
> `fast->next` would crash.

## Key takeaways

- Nodes hold a value and a `next` pointer (plus `prev` if doubly linked); the list ends at `nullptr`.
- When relinking, connect the new node to the rest of the list before redirecting the previous node.
- A dummy head removes the special cases for the first node.
- Reverse with `prev`, `cur`, `next`; find the middle and cycles with fast/slow pointers.
- Lists give $O(1)$ insertion at a known spot but $O(k)$ access and poor cache behaviour.
