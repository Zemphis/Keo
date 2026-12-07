---
id: py-variables-types
version: 1
---

# Variables, types and arithmetic

Python is the other language you can solve problems in. It reads almost like pseudocode, which is why many people
interview in it. This lesson covers the values every program works with, and the few arithmetic rules that surprise
people coming from C++ (or from school maths).

## A first program

```python
name = input()          # reads one line from the keyboard (without the newline)
print("Hello,", name)   # print separates its arguments with a space and ends with a newline
```

Run it with `python hello.py`. There is no `main()`, no `#include` and no compile step: Python starts at the top of
the file and runs each line in turn.

## Variables are names

A variable doesn't need declaring. Assignment binds a **name** to a **value** (an object):

```python
count = 3
count = count + 1    # now 4
count += 1           # now 5
label = "five"       # names have no fixed type: any name can refer to any object
```

`type(x)` tells you what kind of object `x` refers to.

## The basic types

| Type    | Examples             | Notes                                                      |
| ------- | -------------------- | ---------------------------------------------------------- |
| `int`   | `0`, `-7`, `10**20`  | Whole numbers of **any size**: no overflow, no `long long` |
| `float` | `3.14`, `1e9`, `0.1` | Double precision, so `0.1 + 0.2 == 0.30000000000000004`    |
| `bool`  | `True`, `False`      | Capitalised. A kind of int: `True + True == 2`             |
| `str`   | `"hi"`, `'hi'`       | Text. Immutable: you build new strings, never edit one     |
| `None`  | `None`               | "No value". What a function without `return` gives back    |

Because ints never overflow, `2**64` or the product of two large numbers just works. You pay for this with speed:
Python ints are slower than C++'s fixed-size ones.

## Arithmetic

```python
7 / 2     # 3.5   / is always "true" division and always gives a float (even 6 / 2 == 3.0)
7 // 2    # 3     floor division: rounds DOWN
7 % 2     # 1     remainder
2 ** 10   # 1024  power
```

The surprise is negative numbers. `//` rounds **down** (towards minus infinity), not towards zero as in C++, and `%`
takes the **sign of the divisor** so that `a == (a // b) * b + a % b` always holds:

```python
-7 // 2   # -4   (C++ gives -3)
-7 % 2    # 1    (C++ gives -1)
7 % -2    # -1
```

This makes `x % n` a safe way to wrap an index into `0..n-1`, even when `x` is negative.

> [!tip]
> Use `//` whenever you want an index or a count. `len(nums) / 2` is a float, and indexing a list with a float is a
> `TypeError`.

## Converting between types

```python
int("42")      # 42        int(" 42 ") works too: surrounding spaces are ignored
int(3.9)       # 3         int() of a float cuts towards zero
float("2.5")   # 2.5
str(42)        # "42"
round(2.5)     # 2         round() goes to the nearest EVEN number on a tie ("banker's rounding")
round(3.5)     # 4
```

Python never converts a string to a number silently: `"3" + 4` is a `TypeError`, and `"3" * 4` is `"3333"`.

## f-strings

Put an `f` before the quotes and expressions in braces are filled in:

```python
total, n = 17, 4
print(f"average {total / n:.2f} over {n} items")   # average 4.25 over 4 items
```

`:.2f` formats a float with two decimals; `:>5` right-aligns in a width of 5.

## Constants

Python has no `const`. By convention a name in `UPPER_CASE` is meant not to change: `MOD = 10**9 + 7`.
