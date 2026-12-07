---
id: py-control-flow
version: 1
---

# Control flow and functions

Programs make decisions and repeat work. This lesson covers `if`, loops and functions in Python: the building blocks of
every solution you'll write. The big difference from C++ is that **indentation is the syntax**: there are no braces, and
a block is the lines indented under a line ending in `:`.

## Decisions: if, elif and else

```python
if temp > 30:
    print("hot")
elif temp > 15:
    print("mild")
else:
    print("cold")
```

Comparisons are `==`, `!=`, `<`, `<=`, `>`, `>=`, and they can be **chained**: `0 <= i < n` means
`0 <= i and i < n`.

Conditions combine with the words `and`, `or` and `not`. Like C++'s `&&` and `||` they **short-circuit**, which makes
guards safe:

```python
if i < len(nums) and nums[i] > 0:   # nums[i] is only read when i is in range
    ...
```

### Truthiness

Any value can be a condition. These count as false: `False`, `0`, `0.0`, `""`, `[]`, `{}`, `set()` and `None`.
Everything else is true, so `if nums:` means "if the list isn't empty".

## Loops

A `for` loop walks over any sequence. `range` produces the numbers you'd loop over in C++:

```python
for i in range(5):          # 0, 1, 2, 3, 4
    ...
for i in range(2, 10, 3):   # 2, 5, 8   (start, stop, step; stop is never included)
    ...
for ch in "abc":            # loops directly over the items
    ...
```

A `while` loop repeats until something changes:

```python
digits = 0
while x > 0:      # strip digits until none are left
    x //= 10      # // keeps it an int; x /= 10 would make it a float
    digits += 1
```

- `break` leaves the loop immediately; `continue` skips to the next iteration.
- There is no `i++`: write `i += 1`.
- `range(n)` runs `n` times (0 to n − 1); `range(n + 1)` includes `n`. Off-by-one errors move into `range`'s
  arguments.

## Functions

```python
def digit_sum(x: int) -> int:
    total = 0
    while x > 0:
        total += x % 10
        x //= 10
    return total
```

- The `: int` and `-> int` are **type hints**: documentation for readers and tools. Python doesn't check them when
  the program runs.
- A function without `return` returns `None`.
- Parameters can have defaults and be passed by name: `def greet(name, greeting="hi")` can be called as
  `greet("Ada", greeting="hello")`.
- Return several values as a tuple and unpack them:

```python
def min_max(nums):
    return min(nums), max(nums)

lo, hi = min_max([4, 1, 7])   # lo == 1, hi == 7
```

## How arguments are passed

Python passes a reference to the **same object**. What happens next depends on what the function does with it:

```python
def rebind(x):
    x = x * 2          # x now names a new object; the caller's variable is untouched

def mutate(nums):
    nums.append(99)    # changes the one list both names refer to

a, items = 5, [1]
rebind(a)
mutate(items)
print(a, items)        # 5 [1, 99]
```

Ints and strings can't be changed in place (they're immutable), so a function can never change the caller's int.
Lists, dicts and sets can be changed, and the caller sees the change.

## Scope

Names assigned inside a function are local to it. Reading a global works, but assigning to one creates a new local
unless you declare `global name`. In solutions, pass values in and return results instead.
