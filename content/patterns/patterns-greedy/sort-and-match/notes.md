---
id: sort-and-match
version: 1
---

# Sort and match

Two lists face each other (tasks and tools, children and cookies, riders and cars) and each item on one side can be paired
with at most one on the other, provided it's "big enough". The question is how many pairs you can make. The answer is
almost always: **sort both lists and walk them with two pointers**, giving each need the **smallest** thing that satisfies it.

## Why the smallest sufficient item?

Suppose the smallest need is `a` and the smallest tool that satisfies it is `t`. Any optimal pairing can be changed to pair
`a` with `t` without losing a pair:

- if `t` is unused in it, give `t` to `a` (dropping `a`'s old tool, if any);
- if `t` serves some other need `b`, then `b ≥ a`, so `a`'s old tool (if any) is at least `t` and can serve `b`; swap.

So handing out the smallest sufficient tool to the smallest need is always safe, and the rest is the same problem on what's
left. That's an exchange argument in four lines.

## The two-pointer walk

```cpp
std::sort(need.begin(), need.end());
std::sort(have.begin(), have.end());
int i = 0, pairs = 0;                     // i = next unmatched need
for (int x : have)                        // tools from weakest to strongest
    if (i < (int)need.size() && x >= need[i]) { pairs++; i++; }
```

A tool too weak for the smallest remaining need is too weak for every remaining need, so skipping it loses nothing.

## Variants

- **Maximise pairs where the sum fits a limit** (two people per boat): sort, then pair the heaviest with the lightest when they
  fit, moving two pointers inward.
- **Each need takes up to k items**, or items have counts: still sort, but match in blocks.
- **Pairs must differ by at most d**: sort both and advance whichever pointer is behind.

## Cost

$O(n \log n + m \log m)$ for sorting; the walk is linear.

> [!question]- Needs [5, 5], tools [4, 6, 9]. How many pairs?
> 2: 6 and 9 each serve a 5; the 4 serves nothing.

## Key takeaways

- Sort both sides; give each need, smallest first, the smallest item that satisfies it.
- A tool too weak for the smallest remaining need can be discarded.
- The exchange argument: swapping in the smallest sufficient item never loses a pair.
- O(n log n) for the sorts, linear for the walk.
