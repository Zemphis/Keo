---
id: arrays-basics
version: 1
---

# Arrays and strings

Almost every interview problem starts with an array or a string. In Python that means `list` and `str`. A list is a
**dynamic array**: one contiguous block of references to its items. Knowing what that layout makes cheap and what it
makes expensive lets you predict the cost of your code before you run it.

## Contiguous storage

A list stores references to its items side by side. To find `nums[i]`, Python computes the slot's address directly,
so indexing is $O(1)$ no matter how long the list is. Negative indices count from the end: `nums[-1]` is the last
item, also $O(1)$. `len(nums)` is stored, not counted.

A `str` is an immutable sequence of characters: `s[i]` and `len(s)` are $O(1)$, but you can never change a string in
place; every "change" builds a new one.

| Operation                    | Cost             | Why                             |
| ---------------------------- | ---------------- | ------------------------------- |
| `nums[i]`, `nums[-1]`        | $O(1)$           | Address arithmetic              |
| `nums.append(x)`             | $O(1)$ amortized | Occasionally regrows, see below |
| `nums.pop()`                 | $O(1)$           | Nothing moves                   |
| `nums.insert(i, x)`          | $O(n - i)$       | Every later item shifts right   |
| `nums.pop(i)`, `del nums[i]` | $O(n - i)$       | Every later item shifts left    |
| `x in nums`, `nums.index(x)` | $O(n)$           | Must check items one by one     |
| `nums[a:b]`                  | $O(b - a)$       | Builds a new list               |

The pattern: changes at the **back** are cheap, changes near the **front** are expensive. If you need cheap removal
from the front too, use `collections.deque`.

## Growing a list

When `append` runs out of room, the list allocates a bigger block (a fixed fraction bigger), copies the references
over and frees the old block. That copy is $O(n)$, but it happens so rarely that the average cost per `append` is
still $O(1)$; this is called _amortized_ constant time. When you know the final size, `[0] * n` or a list
comprehension builds the list in one go.

> [!warning] Don't change a list while looping over it
> Removing items from a list inside `for x in nums:` shifts the rest left while the loop moves on, so items get
> skipped. Build a new list instead (`[x for x in nums if keep(x)]`), or loop over a copy (`for x in nums[:]:`).

## Iterating safely

Prefer looping over the items directly, and use `enumerate` when you need the index too:

```python
for x in nums:
    ...
for i, x in enumerate(nums):
    ...
```

When the loop compares neighbours, start at 1 so `nums[i - 1]` exists:

```python
increases = 0
for i in range(1, len(nums)):
    if nums[i] > nums[i - 1]:
        increases += 1
```

(`zip(nums, nums[1:])` pairs neighbours too, at the cost of an $O(n)$ copy.) Python checks every index, so reading
past the end raises `IndexError` with a line number instead of reading garbage. And there is no unsigned wraparound:
`range(len(nums) - 1)` on an empty list is just `range(-1)`, which is empty.

Watch out for the opposite surprise: a negative index **doesn't** fail. `nums[i - 1]` with `i = 0` quietly reads the
last item, which is why the loop above starts at 1.

> [!tip] The single-pass scan
> Many array problems can be solved by walking the array once while keeping a little state: the best answer so
> far, the length of the current run, the previous element. Before reaching for nested loops, ask what you would
> need to remember to answer the question in one pass. That turns $O(n^2)$ into $O(n)$ with $O(1)$ extra space.

## Building strings

Because strings are immutable, `s += c` in a loop may copy the whole string each time, which makes the loop $O(n^2)$
in the worst case (CPython sometimes avoids the copy, but you can't rely on it). Collect the pieces in a list and join
once at the end:

```python
parts = []
for word in words:
    parts.append(word.upper())
result = "".join(parts)   # O(total length)
```

To build a string backwards, append the pieces in reverse order and reverse once at the end with `"".join(reversed(parts))`
or `s[::-1]`. Inserting at the front (`s = c + s`) copies the whole string every time.

> [!example] Counting runs in a string
> To compress `"aaabcc"` into `"a3b1c2"`, scan once, track the current character and its count, and append to a
> list of pieces whenever the character changes. One pass, one join, no nested loops.

## Key takeaways

- A `list` is a dynamic array: $O(1)$ indexing (negative indices count from the end), fast in-order scans.
- Work at the back is cheap; `insert`, `pop(0)` and `del` near the front shift items and cost $O(n)$; so do `in`
  and slicing.
- `append` is amortized $O(1)$; build strings with a list and `"".join`, not `+=` in a loop.
- Compare neighbours with `i - 1` starting from `i = 1`; `nums[-1]` silently means the last item.
- Don't remove items from a list while looping over it.
- Many problems need only one pass and a few variables of state.
