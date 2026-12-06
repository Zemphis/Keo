Two radio beacons interfere when their codes combined with XOR produce an **odd number of 1 bits**. You are given the
codes of `n` beacons, `codes[i]`, as non-negative integers.

Return the number of pairs of beacons `i < j` whose codes interfere, that is, `codes[i] ^ codes[j]` has an odd number of
set bits.

**Constraints**

- `1 <= codes.length <= 10^5`
- `0 <= codes[i] <= 2^31 - 1`

**Example 1**

Input: codes = [1, 2, 3]
Output: 2

1 ^ 2 = 3 (two 1 bits, even), 1 ^ 3 = 2 (one bit, odd), 2 ^ 3 = 1 (one bit, odd).

**Example 2**

Input: codes = [5, 6]
Output: 0

5 ^ 6 = 3, which has two 1 bits.

**Example 3**

Input: codes = [7]
Output: 0

A single beacon forms no pair.
