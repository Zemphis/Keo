---
id: bit-tricks
version: 1
---

# Bit tricks

A handful of bit operations come up again and again: testing and setting individual bits, clearing the lowest set bit,
counting bits, the XOR cancellation trick, and using an integer as a set of small items. Each is a one-liner, and knowing
them turns several "clever" interview questions into routine ones.

## Single bits

```cpp
bool isSet(unsigned x, int i)  { return (x >> i) & 1; }
unsigned setBit(unsigned x, int i)    { return x | (1u << i); }
unsigned clearBit(unsigned x, int i)  { return x & ~(1u << i); }
unsigned toggleBit(unsigned x, int i) { return x ^ (1u << i); }
```

`1u << i` builds a **mask** with only bit `i` set. OR turns that bit on, AND with the inverted mask turns it off, XOR
flips it.

## The lowest set bit

- `x & (x - 1)` **clears** the lowest set bit. Subtracting 1 turns the lowest 1 into 0 and every 0 below it into 1;
  ANDing with `x` wipes all of those.
  - `x & (x - 1) == 0` (for `x > 0`) means `x` has exactly one set bit: **x is a power of two**.
- `x & -x` **isolates** the lowest set bit (`12 & -12 == 4`). In two's complement, `-x` is `~x + 1`, which matches `x` only
  at its lowest 1. (Fenwick trees use this.)

## Counting bits

```cpp
int countBits(unsigned x) {
    int c = 0;
    while (x) { x &= x - 1; c++; }   // one iteration per set bit
    return c;
}
```

In practice, use the built-ins: `__builtin_popcount(x)` (and `__builtin_popcountll` for 64-bit) or C++20's
`std::popcount`. The number of set bits is the **popcount**; its **parity** (odd or even) has a neat property:
`popcount(a ^ b)` has the same parity as `popcount(a) + popcount(b)`, because bits set in both cancel in pairs.

## XOR tricks

XOR has three properties that make it special:

- `a ^ a == 0` (anything cancels itself),
- `a ^ 0 == a`,
- order doesn't matter (commutative and associative).

So XOR-ing a list where every value appears twice except one leaves exactly the unpaired value, in $O(n)$ time and
$O(1)$ space:

```cpp
int single = 0;
for (int x : nums) single ^= x;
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

```cpp
for (int mask = 0; mask < (1 << n); mask++) {
    long long sum = 0;
    for (int i = 0; i < n; i++)
        if (mask & (1 << i)) sum += a[i];
    // examine this subset
}
```

> [!question]- What is 40 & -40?
> 8: 40 is `101000`, and its lowest set bit is worth 8.

## Key takeaways

- Masks: `x | (1 << i)` sets, `x & ~(1 << i)` clears, `x ^ (1 << i)` toggles, `(x >> i) & 1` tests bit i.
- `x & (x - 1)` drops the lowest set bit (power-of-two test); `x & -x` isolates it.
- Count bits with `__builtin_popcount` / `std::popcount`; parity of `popcount(a ^ b)` = parity of the sum of popcounts.
- XOR cancels pairs: XOR-ing everything finds the unpaired value in $O(1)$ space.
- An integer is a set of up to 32 or 64 items; looping masks enumerates all subsets.
