A lock manufacturer only uses **two-prime codes**: numbers that are the product of exactly two primes, which may be equal.
For example 6 = 2 · 3, 9 = 3 · 3 and 10 = 2 · 5 are two-prime codes, but 8 = 2 · 2 · 2 (three primes) and 7 (one prime)
are not.

Return how many two-prime codes there are among the integers from 2 to `n`, inclusive.

**Constraints**

- `1 <= n <= 10^6`

**Example 1**

Input: n = 10
Output: 4

The codes are 4, 6, 9 and 10.

**Example 2**

Input: n = 3
Output: 0

**Example 3**

Input: n = 30
Output: 10

4, 6, 9, 10, 14, 15, 21, 22, 25 and 26.
