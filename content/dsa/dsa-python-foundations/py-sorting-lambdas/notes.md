---
id: py-sorting-lambdas
version: 1
---

# Lambdas, sorting and key functions

Sorting is the first step of many solutions: it puts equal things next to each other, unlocks two pointers and binary
search, and makes greedy choices easy. Python sorts with **key functions** rather than comparators, and small
functions are written inline as **lambdas**.

## sorted and list.sort

```python
nums = [5, 2, 9, 1]
ordered = sorted(nums)     # a NEW sorted list; nums is unchanged
nums.sort()                # sorts nums IN PLACE and returns None
sorted("banana")           # works on any iterable: ['a', 'a', 'a', 'b', 'n', 'n']
sorted(nums, reverse=True) # largest first
```

A classic slip is `nums = nums.sort()`, which sets `nums` to `None`.

Both use Timsort: **O(n log n)**, and **stable**, which means items that compare equal keep their original order.

## Key functions

Instead of saying how to compare two items, you say what to compare **each** item by. `key` is called once per item,
and the items are ordered by the results:

```python
words = ["pear", "fig", "banana"]
sorted(words, key=len)                 # ['fig', 'pear', 'banana']
sorted(words, key=str.lower)           # case-insensitive
```

## Lambdas

A `lambda` is a one-expression function without a name: `lambda x: x * 2` is the same as
`def f(x): return x * 2`. It's the usual way to write a key:

```python
people = [("ada", 36), ("alan", 41), ("grace", 36)]
sorted(people, key=lambda p: p[1])     # by age; ada stays before grace (stable)
```

## Sorting by several fields

Tuples compare item by item, like words in a dictionary: first by the first item, and only on a tie by the second. So
a key that returns a tuple sorts by several fields at once:

```python
# by age, then by name
sorted(people, key=lambda p: (p[1], p[0]))
```

To reverse one field but not the others, negate it (for numbers):

```python
# oldest first, then name A to Z
sorted(people, key=lambda p: (-p[1], p[0]))
```

For a field you can't negate (a string), rely on stability instead: sort by the secondary field first, then by the
primary one.

To sort positions rather than values (when two lists go together), sort the indices:

```python
order = sorted(range(len(names)), key=lambda i: scores[i])
```

When the rule really is about comparing two items, `functools.cmp_to_key` turns a comparator returning a negative,
zero or positive number into a key. Reach for it rarely; a tuple key is almost always clearer.

## min, max, sum, any and all

```python
max(words, key=len)                     # 'banana': the longest word
min(people, key=lambda p: p[1])         # the youngest person
sum(x * x for x in nums)                # a generator expression: no list is built
any(x < 0 for x in nums)                # True if at least one is negative
all(len(w) > 2 for w in words)          # True if every word is longer than 2
```

`max` of an empty list is a `ValueError`; pass `default=` when the list may be empty.
