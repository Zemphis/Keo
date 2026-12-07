---
id: fast-slow
version: 1
---

# Fast and slow pointers

Some sequences are defined by "where do I go next?": a linked list, an array where `nxt[i]` names the next index (`nxt`, because `next` is a Python built-in), or a
number replaced by some function of itself. Any such walk over a **finite** set of values must eventually repeat a value,
and from then on it loops forever. The fast/slow pointer technique (Floyd's algorithm) finds that loop using $O(1)$ extra
memory.

## The shape of the walk

Starting from `start` and following `next`, the walk looks like the letter ρ (rho): a **tail** of $\mu$ steps leading into
a **cycle** of length $\lambda$. (The tail may be empty if the start is already on the cycle.)

```
start → a → b → c → d
                ↑       ↓
                g ← f ← e        tail = start, a, b;  cycle = c, d, e, f, g
```

A visited set finds the first repeat easily, but costs $O(\mu + \lambda)$ memory. Floyd's method uses two variables.

## Phase 1: detect the cycle

Move `slow` one step and `fast` two steps at a time. Once both are inside the cycle, the gap between them shrinks by one
each step, so they must meet within $\lambda$ more steps.

```python
slow, fast = nxt[start], nxt[nxt[start]]   # Python has no do-while: take the first step before the loop
while slow != fast:
    slow = nxt[slow]
    fast = nxt[nxt[fast]]
```

(On a structure that can **end**, such as a linked list ending in `None`, check that `fast` and its successor exist;
reaching the end means there is no cycle.)

## Phase 2: find where the cycle starts

Put one pointer back at `start` and leave the other at the meeting point; move **both one step at a time**. They meet
exactly at the first node of the cycle, and the number of steps taken is the tail length $\mu$.

Why, informally: when they first met, `fast` had walked twice as far as `slow`, and the extra distance was a whole number
of laps. That works out to mean the meeting point is as far from the cycle's entrance (going forward) as `start` is, modulo
the cycle length, so walking in step brings them together right at the entrance.

## Phase 3: cycle length

From any node on the cycle, walk until you return to it, counting steps: that's $\lambda$.

```python
length = 1
x = nxt[entry]
while x != entry:
    x = nxt[x]
    length += 1
```

## Where it appears

- Linked list cycle detection and finding the node where the cycle begins.
- Middle of a linked list (fast reaches the end when slow is halfway).
- **Implicit sequences**: repeatedly applying a function such as "sum of squares of digits" or `x -> (x * x + 1) % m`; the
  values must eventually cycle.
- "Find the duplicate" in an array of $n + 1$ values from $1..n$, by treating values as `next` pointers.

> [!question]- next = [1, 2, 0] and start = 2. What are the tail and cycle lengths?
> Tail 0 and cycle 3: starting at 2, the walk 2 → 0 → 1 → 2 is already on the cycle.

## Key takeaways

- A walk following `next` over a finite set forms a tail into a cycle (a ρ shape).
- Phase 1: slow moves 1, fast moves 2; they meet inside the cycle.
- Phase 2: restart one pointer at `start`, move both by 1; they meet at the cycle's entrance after μ steps.
- Phase 3: walk around once from the entrance to measure the cycle length λ.
- $O(\mu + \lambda)$ time and $O(1)$ extra space, versus $O(\mu + \lambda)$ space for a visited set.
