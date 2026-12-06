---
id: interval-cover
version: 1
---

# Covering a range

Given a set of intervals, what is the **fewest** of them that together cover a target range `[0, T]`? Security cameras
covering a corridor, sprinklers covering a lawn, video clips covering a match. A clean greedy solves it: keep extending the
covered prefix as far as possible with each choice.

## The greedy

Maintain `covered`: everything in `[0, covered]` is already covered by the chosen intervals. Initially `covered = 0`.

1. Among the intervals that **start at or before** `covered` (they connect to what's covered), pick the one that reaches
   **farthest**.
2. If it doesn't reach beyond `covered`, there is a gap no interval can bridge: impossible.
3. Otherwise choose it, set `covered` to its end, and repeat until `covered >= T`.

Sorting by start makes step 1 a pointer that only moves forward:

```cpp
std::sort(iv.begin(), iv.end());                 // by start
long long covered = 0;
int chosen = 0, i = 0, n = iv.size();
while (covered < T) {
    long long farthest = covered;
    while (i < n && iv[i][0] <= covered) {       // every interval that connects to the covered prefix
        farthest = std::max(farthest, (long long)iv[i][1]);
        i++;
    }
    if (farthest == covered) return -1;          // nothing extends the cover: a gap
    covered = farthest;
    chosen++;
}
return chosen;
```

Intervals skipped by the pointer are never needed again: they started before the old `covered`, and the best of them was
already taken (or reached no farther).

## Why it's optimal (stays ahead)

Compare greedy with any valid cover, both sorted by how far they reach. After choosing $k$ intervals, greedy's covered prefix
is at least as long as the other solution's after its first $k$: each greedy step picks the farthest reach among
everything that could possibly be the next interval, which includes the other solution's next interval. Since greedy is
never behind, it reaches `T` using no more intervals.

## Details that matter

- **Starting point**: if no interval starts at or before 0, the first step already fails, so the answer is −1.
- **Touching**: for closed intervals `[a, b]`, an interval starting exactly at `covered` connects (`<=`). If the problem
  uses points or half-open semantics differently, adjust the comparison.
- **Degenerate intervals** (`[5, 5]`) never extend the cover; the loop handles them naturally.
- Cost: $O(n \log n)$ for sorting, then linear.

## Related questions

- "Fewest jumps to reach the end of an array" is the same greedy, with each position `i` acting as an interval
  `[i, i + jump[i]]`.
- "Fewest taps to water a garden" builds intervals from tap ranges first, then covers.

> [!question]- Intervals [0, 4], [2, 6], [5, 9], [3, 10]; cover [0, 10]. What does the greedy pick?
> [0, 4], then among intervals starting by 4 ([2, 6] and [3, 10]) the farthest is [3, 10]: 2 intervals.

## Key takeaways

- Extend the covered prefix with the farthest-reaching interval that connects to it.
- Sort by start; one forward pointer collects every connecting interval.
- If the farthest reach doesn't move, there's an unbridgeable gap: return −1.
- The greedy "stays ahead" of any other cover, so it uses the fewest intervals; $O(n \log n)$.
