---
id: bit-pattern
version: 1
---

# Recognising bit tricks

Bit manipulation shows up in interviews in a handful of recognisable situations. Each has a short, standard trick; the work
is noticing which one applies.

## Cues and tricks

| Cue                                                    | Trick                                                         |
| ------------------------------------------------------ | ------------------------------------------------------------- |
| "Every value appears twice except one"                 | XOR everything: pairs cancel, `x ^ x = 0`, `x ^ 0 = x`        |
| A set drawn from at most ~20 items, or from 26 letters | A mask: bit `i` set means item `i` is in the set              |
| "Do these two words share a letter?"                   | Letter masks; they share one if `(m1 & m2) != 0`              |
| "Every value appears three times except one"           | Count each bit position modulo 3                              |
| Power of two, lowest set bit                           | `x & (x - 1)` clears the lowest set bit; `x & -x` isolates it |
| "Try every subset" with n up to about 20               | Loop `mask` from 0 to `2^n - 1`                               |
| Assignment or ordering over n ≤ 16 items               | Bitmask DP: `dp[mask]` over subsets already used              |

## Masks as sets

A Python `int` has no fixed width, so one integer holds a set of any size; masks of up to 64 bits stay especially fast.

```python
s = 0
s |= 1 << i               # add i
s &= ~(1 << i)            # remove i
present = s >> i & 1      # membership
both = a & b              # intersection
either = a | b            # union
count = s.bit_count()     # size (Python 3.10+; bin(s).count("1") before that)
```

Set operations become single integer operations, which is why "compare every pair of words" problems with 26-letter masks run fast.

## Enumerating subsets

```python
for mask in range(1 << n):                  # every subset of n items
    sub = mask
    while sub:                              # every non-empty subset of mask
        ...
        sub = (sub - 1) & mask
```

The second loop, over all masks, visits $3^n$ pairs in total, fine for $n$ up to about 13 in Python ($3^{13} \approx 1.6 \times 10^6$).

## Bitmask DP

When the state is "which items have been used", and $n \le 16$ or so, index the DP by the mask. Process masks in increasing
order: adding an item only turns a bit on, so the new mask is larger and is filled later. Typical costs are $O(2^n \cdot n)$ or
$O(2^n \cdot n^2)$.

## Pitfalls

- Python integers never overflow, so `1 << 40` just works. But `~s` is negative (it equals `-s - 1`); to complement within
  n bits, write `~s & ((1 << n) - 1)` or `s ^ ((1 << n) - 1)`.
- `&`, `|` and `^` bind **more loosely** than `==`: write `(x & 1) == 0`, not `x & 1 == 0`.
- Right-shifting a negative number keeps the sign bit; prefer `unsigned` for pure bit work.

> [!question]- What is 13 & (13 − 1)? 12. 13 is 1101 in binary; clearing its lowest set bit leaves 1100.

## Key takeaways

- XOR cancels pairs; masks turn small sets into integers; `x & (x - 1)` drops the lowest set bit.
- Up to ~20 items: enumerate all 2^n subsets; assignment/ordering over ≤ 16: bitmask DP in increasing mask order.
- Parenthesise bit operations in comparisons, and use 64-bit shifts beyond bit 30.
