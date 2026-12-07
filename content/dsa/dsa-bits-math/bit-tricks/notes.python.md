---
id: bit-tricks
version: 1
---

# Bit tricks

A handful of bit operations come up again and again: testing and setting individual bits, clearing the lowest set bit,
counting bits, the XOR cancellation trick, and using an integer as a set of small items. Each is a one-liner, and knowing
them turns several "clever" interview questions into routine ones.

## Single bits

```python
def is_set(x: int, i: int) -> bool:     return (x >> i) & 1 == 1
def set_bit(x: int, i: int) -> int:     return x | (1 << i)
def clear_bit(x: int, i: int) -> int:   return x & ~(1 << i)
def toggle_bit(x: int, i: int) -> int:  return x ^ (1 << i)
```

`1 << i` builds a **mask** with only bit `i` set. OR turns that bit on, AND with the inverted mask turns it off, XOR
flips it.

## The lowest set bit

- `x & (x - 1)` **clears** the lowest set bit. Subtracting 1 turns the lowest 1 into 0 and every 0 below it into 1;
  ANDing with `x` wipes all of those.
  - `x & (x - 1) == 0` (for `x > 0`) means `x` has exactly one set bit: **x is a power of two**.
- `x & -x` **isolates** the lowest set bit (`12 & -12 == 4`). In two's complement, `-x` is `~x + 1`, which matches `x` only
  at its lowest 1. (Fenwick trees use this.)

## Counting bits

```python
def count_bits(x: int) -> int:          # x >= 0
    c = 0
    while x:
        x &= x - 1                      # one iteration per set bit
        c += 1
    return c
```

In practice, use the built-in: `x.bit_count()` (Python 3.10+; `bin(x).count("1")` on older versions). For negative
numbers, mask to a width first (`(x & 0xFFFFFFFF).bit_count()`), since a Python negative has infinitely many 1s. The number of set bits is the **popcount**; its **parity** (odd or even) has a neat property:
`popcount(a ^ b)` has the same parity as `popcount(a) + popcount(b)`, because bits set in both cancel in pairs.

## XOR tricks

XOR has three properties that make it special:

- `a ^ a == 0` (anything cancels itself),
- `a ^ 0 == a`,
- order doesn't matter (commutative and associative).

So XOR-ing a list where every value appears twice except one leaves exactly the unpaired value, in $O(n)$ time and
$O(1)$ space:

```python
single = 0
for x in nums:
    single ^= x
```

Also: `a ^ b ^ b == a`, so XOR "undoes" itself, and two values are equal exactly when their XOR is 0.

## Masks as small sets

An integer with `n` bits can represent any subset of `n` items: bit `i` is set when item `i` is in the set.

| Set operation | Bit operation   |
| ------------- | --------------- |
| union         | `a \| b`        |
| intersection  | `a & b`         |
| is item i in? | `(a >> i) & 1`  |
| add item i    | `a \| (1 << i)` |
| size          | `popcount(a)`   |

Looping `mask` from 0 to `(1 << n) - 1` visits **every subset** of `n` items, which is a compact way to brute-force
small inputs ($n \le 20$):

```python
for mask in range(1 << n):
    total = 0
    for i in range(n):
        if mask >> i & 1:
            total += a[i]
    # examine this subset
```

> [!question]- What is 40 & -40?
> 8: 40 is `101000`, and its lowest set bit is worth 8.

## Key takeaways

- Masks: `x | (1 << i)` sets, `x & ~(1 << i)` clears, `x ^ (1 << i)` toggles, `(x >> i) & 1` tests bit i.
- `x & (x - 1)` drops the lowest set bit (power-of-two test); `x & -x` isolates it.
- Count bits with `x.bit_count()`; parity of `popcount(a ^ b)` = parity of the sum of popcounts.
- XOR cancels pairs: XOR-ing everything finds the unpaired value in $O(1)$ space.
- An integer is a set of items (any number in Python, but $2^n$ subsets limits $n$ to about 20); looping masks
  enumerates all subsets.
