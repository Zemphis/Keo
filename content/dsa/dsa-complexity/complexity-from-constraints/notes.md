---
id: complexity-from-constraints
version: 1
---

# Reading complexity from constraints

A problem's constraints quietly tell you how fast your solution needs to be. "$1 \le n \le 10^5$" is not decoration:
it rules out $O(n^2)$ and points you at $O(n \log n)$ or better before you write a line. Reading constraints this
way saves you from polishing an approach that can never pass.

## The 10^8 rule of thumb

A typical machine executes roughly $10^8$ simple operations (an addition, a comparison, an array access) per second
in compiled C++. It is a rough number, off by a factor of a few in either direction, but good enough to choose
between complexity classes. Plug the largest $n$ into your complexity and compare with $10^8$:

| Largest $n$          | Usually acceptable       | Typical techniques                                   |
| -------------------- | ------------------------ | ---------------------------------------------------- |
| $\le 10$             | $O(n!)$, $O(n! \cdot n)$ | try every permutation                                |
| $\le 20$             | $O(2^n \cdot n)$         | every subset, bitmask DP                             |
| $\le 500$            | $O(n^3)$                 | triple loop, interval DP, Floyd-Warshall             |
| $\le 5{,}000$        | $O(n^2)$                 | all pairs, 2-D DP                                    |
| $\le 10^5$ to $10^6$ | $O(n \log n)$ or $O(n)$  | sorting, heaps, binary search, hashing, two pointers |
| $\ge 10^9$           | $O(\log n)$ or $O(1)$    | binary search on the answer, math                    |

For example, $n = 10^5$ with $O(n^2)$ is $10^{10}$ operations: about 100 seconds. The same $n$ with $O(n \log n)$ is
about $1.7 \times 10^6$: instant.

> [!tip] Use it in both directions
> If $n \le 20$, the intended solution is probably exponential; don't spend twenty minutes hunting for a
> polynomial one. If $n \le 10^5$, a nested loop over all pairs is almost certainly too slow.

## Powers of two to know

| Power    | Value         | Rounded                      |
| -------- | ------------- | ---------------------------- |
| $2^{10}$ | 1,024         | about a thousand (1 KB)      |
| $2^{20}$ | 1,048,576     | about a million (1 MB)       |
| $2^{30}$ | 1,073,741,824 | about a billion (1 GB)       |
| $2^{31}$ | 2,147,483,648 | just above the largest `int` |
| $2^{32}$ | 4,294,967,296 | about 4 billion              |

These turn logarithms into small numbers: $\log_2 10^6 \approx 20$ and $\log_2 10^9 \approx 30$. So a binary search
over a billion values takes about 30 steps.

## Integer limits and overflow

A 32-bit `int` holds values up to $2^{31} - 1 \approx 2.1 \times 10^9$. Constraints tell you when that is not enough:

- **Products.** Two values up to $10^5$ multiply to $10^{10}$: overflow.
- **Sums.** $10^5$ values each up to $10^9$ sum to $10^{14}$: overflow.
- **Counts of pairs.** $n(n-1)/2$ for $n = 10^5$ is about $5 \times 10^9$: overflow.

Use `long long` (up to about $9.2 \times 10^{18}$) for such results, and make sure the arithmetic happens in
`long long`, not just the variable that stores it:

```cpp
int a = 100000, b = 100000;
long long bad  = a * b;              // multiplies as int: overflows first
long long good = (long long)a * b;   // multiplies as long long
```

> [!warning] Overflow is silent
> Signed integer overflow is undefined behaviour in C++. You won't get an error, just wrong answers on the largest
> tests, which is why they often appear only in the hidden tests.

## The best conceivable runtime

Any correct solution must at least read its input, so if you are given $n$ numbers and the answer depends on all of
them, nothing beats $O(n)$. This **best conceivable runtime** is a target: if you already have $O(n)$, stop
optimising; if you have $O(n \log n)$, ask whether the sort is really needed. If you must output $k$ items, the
output alone costs $O(k)$.

## Memory limits work the same way

Typical limits are a few hundred megabytes. An `int` is 4 bytes and a `long long` 8. So $10^7$ ints is 40 MB (fine),
but a $10^5 \times 10^5$ table of ints is $4 \times 10^{10}$ bytes (impossible). Check a 2-D table's size before
choosing a 2-D DP.

> [!question]- n ≤ 2 × 10^5 and values ≤ 10^9. What complexity and integer type should you aim for when summing subarrays?
> $O(n \log n)$ or $O(n)$ time, and `long long` sums: a subarray can sum to $2 \times 10^{14}$.

## Key takeaways

- About $10^8$ simple operations per second: plug the largest $n$ into your complexity.
- $n \le 20$ allows exponential, $n \le 5000$ allows $O(n^2)$, $n \le 10^5$–$10^6$ needs $O(n \log n)$ or $O(n)$.
- $2^{10} \approx 10^3$, $2^{20} \approx 10^6$, $2^{30} \approx 10^9$; `int` tops out near $2.1 \times 10^9$.
- Use `long long` for big products, sums and pair counts, and cast before multiplying.
- Reading the input is a lower bound: the best conceivable runtime tells you when to stop.
