---
id: sorted-triples
version: 1
---

# Fixing one, sweeping two

Questions about **triples** look like they need three nested loops, $O(n^3)$. On sorted data, fixing the first element
and running opposite-end pointers over the rest brings it down to $O(n^2)$. This lesson covers the loop, handling
duplicates, and the counting trick that makes inequality questions linear per fixed element.

## The basic loop

Sort, then for each first index `i`, look for the other two among the indices after it:

```python
a.sort()
for i in range(n):
    l, r = i + 1, n - 1
    while l < r:
        s = a[i] + a[l] + a[r]
        if s < target:
            l += 1
        elif s > target:
            r -= 1
        else:               # triple found
            l += 1
            r -= 1
```

Restricting the pair to indices after `i` means each set of three positions is considered once.

## Distinct answers: skipping duplicates

If the question asks for **distinct value triples** ("list all different triples summing to zero"), equal values would
produce the same triple repeatedly. Skip them:

- after processing `i`, skip later indices with the same value: `if i > 0 and a[i] == a[i - 1]: continue`
- after recording a triple, move `l` past every copy of `a[l]` and `r` past every copy of `a[r]`.

If the question counts **index triples** (positions, not values), don't skip anything: equal values at different
positions are different triples.

## Counting with an inequality

"How many triples have sum **at most** `x`?" For a fixed `i`, when `a[i] + a[l] + a[r] <= x`, every `r'` between
`l + 1` and `r` also works (those values are no larger than `a[r]`). So count all of them at once:

```python
def count_at_most(a: list[int], x: int) -> int:   # a sorted
    count, n = 0, len(a)
    for i in range(n):
        l, r = i + 1, n - 1
        while l < r:
            if a[i] + a[l] + a[r] <= x:
                count += r - l      # pairs (l, l+1..r)
                l += 1
            else:
                r -= 1
    return count
```

Each fixed `i` costs $O(n)$, so the total is $O(n^2)$, and the count can reach $\binom{n}{3}$. Python ints hold that exactly, but $O(n^2)$ inner steps are slow in Python:
for $n = 3000$ that is about $4.5 \times 10^6$ iterations per call, around a second.

## Ranges as differences

"Sum between `lo` and `hi` inclusive" is two "at most" counts:

$$\#\{lo \le s \le hi\} = \text{countAtMost}(hi) - \text{countAtMost}(lo - 1).$$

This "count up to a bound, then subtract" move appears all over counting problems (exactly K as at most K minus at most
K − 1 is the same idea).

> [!question]- For sorted [1, 2, 3, 4] and x = 7, how many index triples have sum at most 7?
> Two: 1 + 2 + 3 = 6 and 1 + 2 + 4 = 7. (1 + 3 + 4 = 8 and 2 + 3 + 4 = 9 are too big.)

## Key takeaways

- Sort, fix the first element, run opposite-end pointers on the rest: triples in $O(n^2)$.
- Skip equal values only when the question asks for distinct value triples, not index triples.
- With an inequality, add `r - l` pairs at once when the sum fits, then move `l`.
- Count a range as countAtMost(hi) − countAtMost(lo − 1).
- $O(n^2)$ is fine for $n$ in the low thousands, even in Python.
