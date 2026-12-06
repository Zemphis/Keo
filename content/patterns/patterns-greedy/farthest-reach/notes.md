---
id: farthest-reach
version: 1
---

# Farthest reach

Many "can you get to the end?" and "fewest steps to the end?" problems on a line have a greedy core: instead of tracking
**which** positions you can reach, track only **how far** you can reach. Because everything up to that point is reachable,
one number captures the whole state.

## Reachability

Each position `i` lets you advance up to `reach[i]` steps. Scan left to right with `far`, the farthest position reachable so
far:

```cpp
int far = 0;
for (int i = 0; i < n && i <= far; i++)
    far = std::max(far, i + reach[i]);
bool ok = far >= n - 1;
```

If `i > far`, position `i` and everything after it is unreachable: nothing before `i` gets you there.

## Fewest jumps: BFS over ranges

With 0 jumps you're at position 0. With 1 jump you can be anywhere in `[1, reach[0]]`. In general, the positions reachable
with exactly `k` jumps (and not fewer) form a **contiguous range**, and the next range ends at the farthest point reachable
from any position in the current one. That's breadth-first search where each level is an interval, so the scan is linear:

```cpp
int jumps = 0, end = 0, far = 0;            // [.., end] reachable with `jumps` jumps
for (int i = 0; i < n - 1; i++) {
    far = std::max(far, i + reach[i]);
    if (i == end) {                          // finished this level
        if (far <= i) return -1;             // stuck: the next level would be empty
        jumps++;
        end = far;
        if (end >= n - 1) break;
    }
}
```

The loop runs to `n - 2` because once you stand on the last position no more jumps are needed.

## Why the ranges are contiguous

If you can reach `p` with at most `k` jumps, you can reach every position between 0 and `p` with at most `k` jumps: the
jump that landed beyond or on it could have landed shorter. So "reachable with at most k jumps" is a prefix, and each level
adds a contiguous block.

## The same idea elsewhere

- **Covering an interval with the fewest segments**: sort by start, and at each step choose the segment reaching farthest
  among those starting within the covered part.
- **Fewest refuelling stops**: same levels, but the choice among stations passed is made with a heap (see the next lesson).

> [!question]- reach = [2, 0, 0]. Can you get to the end?
> Yes: from position 0 you can jump 2 steps straight to position 2.

## Key takeaways

- Track the farthest reachable position instead of the set of reachable positions.
- Fewest jumps = BFS where each level is a contiguous range; extend the range to the farthest point reachable from it.
- If a level ends without extending, the end is unreachable: return -1.
- Linear time, constant space.
