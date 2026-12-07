---
id: py-lists-strings
version: 1
---

# Lists and strings hands-on

Python's `list` is what C++ calls `std::vector`: a resizable array. A `str` is a sequence of characters you can read
like a list but never change. Between them they carry most interview solutions.

## Lists

```python
nums = [5, 3, 8]
nums.append(1)        # [5, 3, 8, 1]       amortized O(1), like push_back
last = nums.pop()     # 1; nums is [5, 3, 8]  pop from the end: O(1)
nums.insert(0, 9)     # [9, 5, 3, 8]       O(n): everything shifts
len(nums)             # 4
nums[0], nums[-1]     # 9 and 8            negative indices count from the end
7 in nums             # False              a linear scan: O(n)
```

Reading `nums[len(nums)]` raises `IndexError`. Python checks every index, so a bad one is a crash with a line number,
not silent garbage as in C++.

### Slicing

`nums[a:b]` is a **new list** with the items from index `a` up to (not including) `b`. Either end may be left out:

```python
nums = [0, 1, 2, 3, 4, 5]
nums[1:4]    # [1, 2, 3]
nums[:2]     # [0, 1]
nums[3:]     # [3, 4, 5]
nums[::-1]   # [5, 4, 3, 2, 1, 0]   a reversed copy
nums[::2]    # [0, 2, 4]
```

A slice copies its items, so it costs O(k) for k items. Slicing inside a loop can quietly turn O(n) into O(n²).

### Building lists

A **list comprehension** builds a list from a loop in one expression:

```python
squares = [x * x for x in range(5)]           # [0, 1, 4, 9, 16]
evens = [x for x in nums if x % 2 == 0]
```

`enumerate` gives indices with the items, and `zip` walks several lists together:

```python
for i, x in enumerate(nums):
    ...
for name, score in zip(names, scores):
    ...
```

### 2-D lists and the aliasing trap

```python
grid = [[0] * cols for _ in range(rows)]   # right: a new row each time
bad = [[0] * cols] * rows                  # wrong: `rows` references to ONE row
bad[0][0] = 1                              # ...so every row now starts with 1
```

`[x] * n` copies the _reference_ `n` times. That's fine for numbers, which are never changed in place, but not for
lists.

## Strings

```python
s = "Hello, World"
len(s), s[0], s[-1]     # 12, 'H', 'd'     a character is just a string of length 1
s[7:]                   # 'World'
s.lower()               # 'hello, world'   methods return NEW strings
s.split(", ")           # ['Hello', 'World']
" x ".strip()           # 'x'
"42".isdigit()          # True
"-".join(["a", "b"])    # 'a-b'
```

Strings are **immutable**: `s[0] = "J"` is a `TypeError`. You make a new string instead (`"J" + s[1:]`).

### Building a string piece by piece

Adding to a string in a loop (`out += piece`) may copy the whole string each time, which can make the loop O(n²).
Collect the pieces in a list and join once at the end:

```python
parts = []
for word in words:
    parts.append(word.upper())
result = " ".join(parts)    # O(total length)
```

### Characters as numbers

`ord` gives a character's code and `chr` turns a code back into a character:

```python
ord("a")                     # 97
chr(ord("a") + 2)            # 'c'
ord(ch) - ord("a")           # 0 for 'a' ... 25 for 'z': a handy index into a 26-slot list
int("7"), str(7)             # 7 and '7'
```
