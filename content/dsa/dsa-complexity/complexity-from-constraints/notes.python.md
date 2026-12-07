---
id: complexity-from-constraints
version: 1
---

# Reading complexity from constraints

A problem's constraints quietly tell you how fast your solution needs to be. "$1 \le n \le 10^5$" is not decoration:
it rules out $O(n^2)$ and points you at $O(n \log n)$ or better before you write a line. Reading constraints this
way saves you from polishing an approach that can never pass.

## The 10^7 rule of thumb for Python

Compiled C++ runs roughly $10^8$ simple operations (an addition, a comparison, a list access) per second. Python runs
each of those through the interpreter, so plan for about **$10^7$ per second**, ten times fewer. It is a rough number,
off by a factor of a few in either direction, but good enough to choose between complexity classes. Plug the largest
$n$ into your complexity and compare with $10^7$:

| Largest $n$          | Usually acceptable in Python | Typical techniques                                   |
| -------------------- | ---------------------------- | ---------------------------------------------------- |
| $\le 10$             | $O(n!)$                      | try every permutation (`itertools.permutations`)     |
| $\le 18$             | $O(2^n \cdot n)$             | every subset, bitmask DP                             |
| $\le 200$            | $O(n^3)$                     | triple loop, interval DP, Floyd-Warshall             |
| $\le 2{,}000$        | $O(n^2)$                     | all pairs, 2-D DP                                    |
| $\le 10^5$ to $10^6$ | $O(n \log n)$ or $O(n)$      | sorting, heaps, binary search, hashing, two pointers |
| $\ge 10^9$           | $O(\log n)$ or $O(1)$        | binary search on the answer, math                    |

For example, $n = 10^5$ with $O(n^2)$ is $10^{10}$ operations: over a quarter of an hour in Python. The same $n$ with
$O(n \log n)$ is about $1.7 \times 10^6$: a fraction of a second.

Built-in functions written in C (`sorted`, `sum`, `max`, `set`, `dict` lookups, `str.join`) run much faster than an
equivalent Python loop, so leaning on them buys back a lot of the gap.

> [!tip] Use it in both directions
> If $n \le 20$, the intended solution is probably exponential; don't spend twenty minutes hunting for a
> polynomial one. If $n \le 10^5$, a nested loop over all pairs is almost certainly too slow.

## Powers of two to know

| Power    | Value         | Rounded                                    |
| -------- | ------------- | ------------------------------------------ |
| $2^{10}$ | 1,024         | about a thousand (1 KB)                    |
| $2^{20}$ | 1,048,576     | about a million (1 MB)                     |
| $2^{30}$ | 1,073,741,824 | about a billion (1 GB)                     |
| $2^{31}$ | 2,147,483,648 | just above a 32-bit int in other languages |
| $2^{32}$ | 4,294,967,296 | about 4 billion                            |

These turn logarithms into small numbers: $\log_2 10^6 \approx 20$ and $\log_2 10^9 \approx 30$. So a binary search
over a billion values takes about 30 steps.

## No overflow, but big numbers aren't free

Python integers have arbitrary precision, so the overflow traps of C++ and Java don't exist:

```python
a = 100_000
print(a * a)              # 10000000000, exact
print(a * (a - 1) // 2)   # 4999950000, exact
print(2 ** 100)           # 1267650600228229401496703205376
```

Two things still matter:

- **Huge numbers are slow.** Arithmetic on a number with thousands of digits costs time proportional to its size.
  When a problem says "return the answer modulo $10^9 + 7$", take `% MOD` as you go rather than building a
  gigantic number and reducing it at the end.
- **Other languages overflow.** If you translate a solution to C++ or Java, sums of $10^5$ values up to $10^9$
  ($10^{14}$) and pair counts like $n(n-1)/2$ need 64-bit integers there.

## The best conceivable runtime

Any correct solution must at least read its input, so if you are given $n$ numbers and the answer depends on all of
them, nothing beats $O(n)$. This **best conceivable runtime** is a target: if you already have $O(n)$, stop
optimising; if you have $O(n \log n)$, ask whether the sort is really needed. If you must output $k$ items, the
output alone costs $O(k)$.

## Memory limits work the same way

Typical limits are a few hundred megabytes, and Python objects are bigger than you might expect. A list stores an
8-byte reference per item, and each distinct int object takes about 28 bytes. So a list of $10^6$ distinct ints is
about 36 MB, and a $10^4 \times 10^4$ table of them would need gigabytes. Check a 2-D table's size before choosing a
2-D DP, and keep only the rows you need when you can.

> [!question]- n ≤ 2 × 10^5 and values ≤ 10^9. What complexity should you aim for when summing subarrays in Python?
> $O(n \log n)$ or $O(n)$ time. The sums can reach $2 \times 10^{14}$, which Python ints handle exactly (C++ would
> need `long long`).

## Key takeaways

- About $10^7$ simple operations per second in Python ($10^8$ in C++): plug the largest $n$ into your complexity.
- $n \le 18$ allows exponential, $n \le 2000$ allows $O(n^2)$, $n \le 10^5$–$10^6$ needs $O(n \log n)$ or $O(n)$.
- $2^{10} \approx 10^3$, $2^{20} \approx 10^6$, $2^{30} \approx 10^9$.
- Python ints never overflow, but huge ones are slow: reduce modulo as you go.
- Reading the input is a lower bound: the best conceivable runtime tells you when to stop.
