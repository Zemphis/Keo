---
id: xor-tricks
version: 1
---

# XOR tricks

XOR (`^`) compares bits: the result has a 1 wherever the inputs differ. Three algebraic facts make it a tool for finding
things in $O(1)$ extra space:

- $x \oplus x = 0$ (a value cancels itself),
- $x \oplus 0 = x$,
- XOR is commutative and associative, so the order of operations doesn't matter.

## The unpaired value

If every value appears an even number of times except one, which appears an odd number of times, the XOR of everything is
that value: each evenly repeated value cancels to 0, regardless of where its copies sit.

```cpp
int x = 0;
for (int v : values) x ^= v;
return x;
```

No hash map, no sorting, constant space.

## The missing number

The values `0..n` with one missing are given in any order. XOR all indices `0..n` and all the given values: everything present
appears twice and cancels, and the missing value appears once.

## Two unpaired values

If exactly two values `a` and `b` appear once and the rest twice, the total XOR is `a ^ b`, which is non-zero. Pick any set
bit of it (`d = t & -t`): `a` and `b` differ there. Split all values by that bit and XOR each group separately; each group
contains exactly one of `a`, `b` plus some cancelling pairs.

## Swapping and toggling

- `x ^= 1 << i` toggles bit `i`, the basis for "flip switch i" simulations.
- `a ^= b; b ^= a; a ^= b;` swaps without a temporary (a party trick; `std::swap` is clearer and as fast).

## When XOR doesn't help

If the other values appear **three** times, XOR leaves the wrong result. Count each bit position across all values modulo 3
instead: the bits of the single value are the positions whose count isn't a multiple of 3.

> [!question]- What is 6 ^ 3 ^ 6? 3. The two 6s cancel.

## Key takeaways

- x ^ x = 0, x ^ 0 = x, and order doesn't matter, so even repeats cancel.
- XOR of everything finds the value with an odd count; XOR with 0..n finds a missing number.
- Two singles: split by a bit where they differ.
- For triples, count bits modulo 3 instead.
