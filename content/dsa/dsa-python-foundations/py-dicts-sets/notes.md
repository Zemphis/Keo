---
id: py-dicts-sets
version: 1
---

# Dictionaries, sets and tuples

A `dict` maps keys to values and a `set` holds unique items. Both are hash tables (C++'s `unordered_map` and
`unordered_set`), so looking a key up takes **O(1) on average**. Tuples are the fixed-size records that often serve
as their keys.

## Dictionaries

```python
ages = {"ada": 36, "alan": 41}
ages["grace"] = 85           # add or overwrite
ages["ada"]                  # 36
ages["bob"]                  # KeyError: reading a missing key is an error
"bob" in ages                # False: check first...
ages.get("bob", 0)           # 0: ...or read with a default
del ages["alan"]
len(ages)                    # 2
```

Unlike C++'s `map[key]`, reading a missing key **does not create it**; it raises `KeyError`. Use `in`, `get`, or
`setdefault(key, default)` (which inserts the default if the key is missing and returns the value).

Iterating gives the keys, in the order they were **inserted** (Python guarantees this):

```python
for name in ages: ...               # keys
for age in ages.values(): ...
for name, age in ages.items(): ...  # both at once
```

### Counting

The most common dictionary pattern in interviews:

```python
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
```

(The next lessons show `collections.Counter`, which does this in one line.)

## Sets

```python
seen = set()           # {} would be an empty DICT
seen.add(3)
3 in seen              # True, O(1) on average
seen.discard(7)        # no error if 7 is missing (remove() would raise KeyError)
a, b = {1, 2, 3}, {2, 3, 4}
a | b                  # {1, 2, 3, 4}  union
a & b                  # {2, 3}        intersection
a - b                  # {1}           difference
set(nums)              # remove duplicates from a list (order is lost)
```

Sets have no order you can rely on. Sort them (`sorted(s)`) when the order matters.

## Tuples

A tuple is an **immutable** sequence, written with commas (the parentheses are usually optional):

```python
point = (3, 4)
x, y = point            # unpacking
a, b = b, a             # swap: builds the tuple (b, a), then unpacks it
point[0] = 5            # TypeError: tuples can't be changed
single = (5,)           # a one-item tuple needs the comma; (5) is just 5
```

## What can be a key

Dictionary keys and set items must be **hashable**: their value can never change. Numbers, strings, tuples of
hashable things and `frozenset` are hashable; lists, dicts and sets are not:

```python
visited = set()
visited.add((row, col))      # fine: a tuple
visited.add([row, col])      # TypeError: unhashable type: 'list'
groups = {}
groups[tuple(sorted(word))] = word   # turn a list into a tuple to use it as a key
```

## Costs

| Operation        | dict / set | list                    |
| ---------------- | ---------- | ----------------------- |
| `x in ...`       | O(1) avg   | O(n)                    |
| add / `d[k] = v` | O(1) avg   | O(1) amortized (append) |
| delete one item  | O(1) avg   | O(n)                    |

Turning a list into a set first (`allowed = set(nums)`) is a standard way to replace an O(n) search inside a loop with
an O(1) one.
