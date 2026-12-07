---
id: binary-numbers
version: 1
---

# Binary and two's complement

Computers store integers as bits, and a whole family of interview questions (bit manipulation, overflow, "why is this
negative?") depends on knowing exactly how. This lesson covers binary representation, the bitwise operators, how
negative numbers are stored, and how Python's unlimited-size integers change the usual pitfalls.

## Binary representation

In binary, each position is a power of two. `1101` means $1 \cdot 8 + 1 \cdot 4 + 0 \cdot 2 + 1 \cdot 1 = 13$. Bit 0 is
the rightmost (least significant) bit.

- **Decimal to binary**: repeatedly divide by 2; the remainders, read from last to first, are the bits.
  13 → 6 r1 → 3 r0 → 1 r1 → 0 r1, so `1101`.
- **Binary to decimal**: add the powers of two where a bit is 1.

Python has helpers for both: `bin(13)` is `'0b1101'`, `int("1101", 2)` is 13, and `f"{13:08b}"` pads to `00001101`.
`(13).bit_length()` is 4 (the number of bits needed) and `(13).bit_count()` is 3 (the number of 1 bits).

In C++ or Java an `int` has a fixed 32 bits. A Python `int` has **as many bits as it needs**, which removes overflow but
changes a few habits, below.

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

> [!tip] Precedence
> In Python the bitwise operators bind **more** tightly than comparisons, so `x & 1 == 0` means `(x & 1) == 0`, as
> you'd hope. (In C, C++ and Java it is the other way round, a classic bug.) Shifts bind less tightly than `+`:
> `1 << k + 1` is `1 << (k + 1)`. When in doubt, parenthesise.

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
- Adding two's-complement numbers uses the same circuit as unsigned addition, which is why hardware uses it.

Python behaves as if a negative number had **infinitely many** 1 bits on the left. So `-1 & x == x` still holds, and
`~x == -x - 1` always. But `bin(-5)` prints `'-0b101'` (a sign and the magnitude), not the bit pattern. To see or work
with a fixed width, mask it: `-5 & 0xFF` is `0b11111011` (251), the 8-bit two's-complement pattern.

## Shifts in Python

- `x << k` multiplies by $2^k$ and **never overflows**: `1 << 40` and `1 << 100` are exact. No `1LL` trick needed.
- `x >> k` is floor division by $2^k$, also for negatives: `-8 >> 1 == -4` and `-5 >> 1 == -3`.
- Shifting by a negative amount raises `ValueError`.

## Simulating fixed-width integers

Some problems ask you to behave like a 32-bit machine (reverse the bits of a 32-bit value, emulate overflow). Mask with
`& 0xFFFFFFFF` to keep the low 32 bits as an unsigned value, and convert back to signed when needed:

```python
MASK = 0xFFFFFFFF
u = (a + b) & MASK                            # wraps like a 32-bit unsigned add
signed = u - (1 << 32) if u >> 31 else u      # reinterpret bit 31 as the sign
```

## No overflow, but size isn't free

`2**31 + 1` is just a bigger int in Python: there is no `INT_MAX` and no undefined behaviour. The catch is speed: a
number with thousands of bits makes every operation slower, so counting problems still reduce `% (10**9 + 7)` as they
go. And when you translate a Python solution to C++ or Java, remember that their `int` stops at about $2.1 \times 10^9$.

> [!question]- What is 6 ^ 3, and why?
> 5: `110 ^ 011 = 101`. XOR keeps the bits where the two numbers differ.

## Key takeaways

- Bit k has value $2^k$; `bin`, `int(s, 2)`, `bit_length` and `bit_count` convert and count.
- `&` both, `|` either, `^` different, `~` flip; shifts multiply or divide by powers of two.
- Two's complement: negate by inverting and adding 1; `-1` is all ones and `~x == -x - 1`.
- Python ints have unlimited width: shifts never overflow, negatives act as infinitely many leading 1s, and you mask with
  `& 0xFFFFFFFF` to get a fixed width.
- In Python `x & 1 == 0` means `(x & 1) == 0`; in C-family languages it doesn't.
