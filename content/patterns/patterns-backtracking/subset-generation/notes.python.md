---
id: subset-generation
version: 1
---

# Generating subsets

A set of $n$ items has $2^n$ subsets: each item is either in or out. When $n$ is small (up to about 20), visiting every subset
is fast enough, and it's the simplest correct approach to "how many selections satisfy…" questions. There are two clean
ways to do it: recursion with include/skip, and bitmasks.

## Include or skip

At item `i`, branch twice: once without it, once with it. Carry whatever summary you need (here, the running sum):

```python
def count_in_range(a: list[int], lo: int, hi: int) -> int:
    n = len(a)

    def go(i: int, total: int, taken: int) -> int:
        if i == n:                                       # a complete subset
            return 1 if taken > 0 and lo <= total <= hi else 0
        return (go(i + 1, total, taken)                  # skip a[i]
                + go(i + 1, total + a[i], taken + 1))    # take a[i]

    return go(0, 0, 0)
```

Passing the running sum as a parameter means there is nothing to undo: each call has its own copy.

## Bitmasks

Each integer `mask` from `0` to `2^n - 1` is a subset: bit `i` set means item `i` is included.

```python
count = 0
for mask in range(1, 1 << n):                            # start at 1 to skip the empty subset
    total = 0
    for i in range(n):
        if mask >> i & 1:
            total += a[i]
    if lo <= total <= hi:
        count += 1
```

This costs $O(2^n \cdot n)$. The recursive version costs $O(2^n)$ because each subset's sum is built incrementally, which
matters at $n = 20$ (about $10^6$ versus $2 \times 10^7$ operations, both fine).

## Pruning (when values are non-negative)

If every value is non-negative and the running sum already exceeds the upper bound, no extension can come back down: return
immediately. With negative values that pruning is **wrong**, since a later negative value could bring the sum back into
range. Only prune with facts that hold for every completion.

## Details

- **Empty subset**: decide whether it counts. Many problems say "non-empty"; track the number of items taken, or start the
  mask loop at 1.
- **Equal values** are different items: subsets `{a[0]}` and `{a[1]}` are different even if `a[0] == a[1]`, unless the
  problem says to count distinct value sets.
- **Speed**: the bitmask loop does $2^{20} \cdot 20 \approx 2 \times 10^7$ steps for $n = 20$, a few seconds of Python;
  the recursion carries the sum and does only $O(2^n)$ work. Sums never overflow (Python integers are unbounded).

> [!question]- How many non-empty subsets of [2, 2, 2] have sum exactly 4?
> 3: any two of the three items. Equal values at different positions are different items.

## Key takeaways

- n items have $2^n$ subsets; up to n ≈ 20 they can all be visited.
- Include/skip recursion carries a running summary: $O(2^n)$.
- Bitmasks enumerate subsets as integers: $O(2^n \cdot n)$.
- Prune only with facts true for every completion (stopping once the sum passes the upper bound is safe only for non-negative values).
- Decide whether the empty subset counts; equal values at different positions are different items.
