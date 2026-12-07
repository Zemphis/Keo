---
id: py-classes-references
version: 1
---

# Classes, dataclasses and references

Classes group data with the functions that work on it. In Python they're short to write, and for plain records a
**dataclass** writes most of the class for you. This lesson also covers the rule behind many Python bugs: every
variable is a **reference** to an object.

## A class

```python
class Account:
    def __init__(self, owner: str, balance: int = 0):
        self.owner = owner          # attributes are created by assigning to self
        self.balance = balance

    def deposit(self, amount: int) -> None:
        self.balance += amount

    def __repr__(self) -> str:      # how it prints
        return f"Account({self.owner!r}, {self.balance})"

acct = Account("ada")
acct.deposit(50)
print(acct)                         # Account('ada', 50)
```

- `__init__` is the constructor. Every method takes the object itself as its first parameter, called `self` by
  convention; Python passes it for you (`acct.deposit(50)` calls `Account.deposit(acct, 50)`).
- There is no `public` / `private`. A leading underscore (`self._cache`) means "internal, please don't touch".

## Dataclasses

For a class that mostly holds data, `@dataclass` generates `__init__`, a readable `__repr__` and `__eq__` (compare
field by field) from the annotated fields:

```python
from dataclasses import dataclass

@dataclass
class Point:
    x: int
    y: int = 0

p = Point(3, 4)
print(p)                  # Point(x=3, y=4)
print(p == Point(3, 4))   # True: compared by value
```

`@dataclass(order=True)` also generates `<`, `>` and friends, comparing fields in order, so a list of them can be
sorted. `@dataclass(frozen=True)` makes instances immutable (and hashable, so they can be dict keys).

## Everything is a reference

Assignment never copies. It makes a second name for the **same object**:

```python
a = [1, 2]
b = a           # b and a are the same list
b.append(3)
print(a)        # [1, 2, 3]
print(a is b)   # True: the same object
print(a == [1, 2, 3])   # True: equal values
```

`==` compares values; `is` asks "the very same object?". Use `is` only with `None` (`if x is None:`).

This is harmless for immutable objects (ints, strings, tuples): nothing can change them, so sharing is invisible.
It matters for lists, dicts, sets and your own objects.

## Copying

```python
nums2 = nums[:]          # or list(nums), nums.copy(): a new list with the same items
import copy
grid2 = copy.deepcopy(grid)
```

A **shallow** copy makes a new outer container but shares the items inside it. For a list of lists that means the
rows are still shared:

```python
grid = [[0, 0], [0, 0]]
shallow = grid[:]
shallow[0][0] = 9        # changes grid[0][0] too: the rows are shared
deep = copy.deepcopy(grid)
deep[1][1] = 7           # grid is untouched
```

For backtracking, the usual fix is to copy only what you store: `results.append(path[:])`, not
`results.append(path)`.

## The mutable default argument

Default values are created **once**, when the `def` runs, not on every call:

```python
def add_item(item, bag=[]):      # one list, shared by every call that uses the default
    bag.append(item)
    return bag

add_item(1)   # [1]
add_item(2)   # [1, 2]  surprise
```

Use `None` as the default and create the list inside: `def add_item(item, bag=None): bag = [] if bag is None else bag`.
