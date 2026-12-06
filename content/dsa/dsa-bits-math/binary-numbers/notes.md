---
id: binary-numbers
version: 1
---

# Binary and two's complement

Computers store integers as bits, and a whole family of interview questions (bit manipulation, overflow, "why is this
negative?") depends on knowing exactly how. This lesson covers binary representation, the bitwise operators, how
negative numbers are stored, and the shift and overflow pitfalls in C++.

## Binary representation

In binary, each position is a power of two. `1101` means $1 \cdot 8 + 1 \cdot 4 + 0 \cdot 2 + 1 \cdot 1 = 13$. Bit 0 is
the rightmost (least significant) bit.

- **Decimal to binary**: repeatedly divide by 2; the remainders, read from last to first, are the bits.
  13 → 6 r1 → 3 r0 → 1 r1 → 0 r1, so `1101`.
- **Binary to decimal**: add the powers of two where a bit is 1.

An `int` usually has 32 bits; `long long` has 64.

## Bitwise operators

They work on each bit position independently:

| Operator | Name        | Bit result               | Example (`12 = 1100`, `10 = 1010`) |
| -------- | ----------- | ------------------------ | ---------------------------------- |
| `a & b`  | AND         | 1 if both are 1          | `1000` = 8                         |
| `a \| b` | OR          | 1 if either is 1         | `1110` = 14                        |
| `a ^ b`  | XOR         | 1 if they differ         | `0110` = 6                         |
| `~a`     | NOT         | flips every bit          | `~12` = −13 (see below)            |
| `a << k` | left shift  | moves bits up k places   | `3 << 2` = 12 (multiply by $2^k$)  |
| `a >> k` | right shift | moves bits down k places | `12 >> 2` = 3 (divide by $2^k$)    |

> [!warning] Precedence
> `&`, `^` and `|` bind **less** tightly than `==`. `x & 1 == 0` parses as `x & (1 == 0)`. Always parenthesise:
> `(x & 1) == 0`.

## Two's complement: negative numbers

Signed integers use **two's complement**. To negate a number: invert every bit and add 1.

```
 5 = 0000 0101
~5 = 1111 1010
-5 = 1111 1011   (~5 + 1)
```

Consequences worth knowing:

- The highest bit is the sign bit: 1 means negative.
- `-1` is **all ones**, so `-1 & x == x` for any `x`.
- `~x == -x - 1`, which is why `~12 == -13`.
- The range is asymmetric: a 32-bit `int` holds $-2^{31}$ to $2^{31} - 1$ (about ±2.1 billion). `-INT_MIN` overflows,
  and so does `abs(INT_MIN)`.
- Adding two's-complement numbers uses the same circuit as unsigned addition, which is why hardware uses it.

## Shifts and their pitfalls

- `x << k` multiplies by $2^k$ as long as the result fits.
- `1 << 31` shifts into the sign bit of an `int`, and `1 << 40` shifts past its width: both are bugs. For large shifts,
  shift a 64-bit one: `1LL << 40`.
- Shifting by a negative amount or by at least the type's width is undefined behaviour.
- Right-shifting a **negative** number: before C++20 the result was implementation-defined; since C++20 it is an
  arithmetic shift (copies of the sign bit come in from the left), so `-8 >> 1 == -4`. For bit tricks, prefer unsigned
  types (`unsigned`, `uint32_t`), whose shifts always fill with zeros.

## Overflow

Signed overflow (`INT_MAX + 1`) is **undefined behaviour** in C++: the compiler may assume it never happens, and results
can be surprising. Unsigned arithmetic wraps around modulo $2^{32}$ (or $2^{64}$), which is well defined. If a value may
exceed about $2 \times 10^9$, use `long long`; if it may exceed about $9 \times 10^{18}$, rethink the approach.

> [!question]- What is 6 ^ 3, and why?
> 5: `110 ^ 011 = 101`. XOR keeps the bits where the two numbers differ.

## Key takeaways

- Bit k has value $2^k$; convert to binary by repeated division by 2.
- `&` both, `|` either, `^` different, `~` flip; shifts multiply or divide by powers of two.
- Two's complement: negate by inverting and adding 1; `-1` is all ones and `~x == -x - 1`.
- Use `1LL << k` for k ≥ 31; prefer unsigned types for bit tricks; parenthesise `&` in comparisons.
- Signed overflow is undefined behaviour; unsigned arithmetic wraps.
