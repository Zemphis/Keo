---
id: copy-and-move
version: 1
---

# Copying, mutability and identity

Since assignment never copies in Python, you copy on purpose, and the question is always **how deep**. Getting it wrong
gives the classic bug where changing a "copy" changes the original. This lesson covers shallow and deep copies,
immutable types that are safe to share, and hashability.

## Ways to copy

| Expression                      | What you get                                    |
| ------------------------------- | ----------------------------------------------- |
| `b = a`                         | No copy: a second name for the same object      |
| `a[:]`, `list(a)`, `a.copy()`   | A new list holding the **same** elements        |
| `dict(d)`, `d.copy()`, `set(s)` | A new dict or set holding the same keys/values  |
| `copy.copy(x)`                  | A shallow copy of any object                    |
| `copy.deepcopy(x)`              | A new object, with everything inside copied too |

## Shallow vs deep

A **shallow** copy makes a new outer container, but its slots point at the same inner objects. That's fine for a list
of ints or strings (immutable), and a trap for nested mutable data:

```python
import copy

grid = [[0, 0], [0, 0]]
shallow = grid[:]               # new outer list, same row lists
deep = copy.deepcopy(grid)      # new outer list and new rows

shallow[0][0] = 1
print(grid[0][0])               # 1: the row is shared
deep[1][1] = 9
print(grid[1][1])               # 0: deep copies share nothing mutable
```

`deepcopy` walks the whole structure (it handles cycles and shared references), so it's slower; use it when nested
mutable objects must be independent. For a list of lists, `[row[:] for row in grid]` is the fast, explicit option.

## Immutable types are safe to share

`int`, `float`, `str`, `bytes`, `tuple` and `frozenset` can't change after creation, so there's never a reason to copy
them: every holder sees the same value forever. That's why `copy.copy` of a tuple may just return the same tuple. A tuple
is only **fully** immutable if everything inside it is: `(1, [2])` holds a mutable list.

## Hashability

Dict keys and set members must be **hashable**: they need a `__hash__` that never changes, consistent with `__eq__`
(equal objects must have equal hashes). Immutable built-ins are hashable; lists, dicts and sets aren't. Use a tuple or a
frozenset as a key instead:

```python
seen = set()
seen.add((3, 4))                 # fine: a tuple
seen.add(frozenset({1, 2}))      # fine
# seen.add([3, 4])               # TypeError: unhashable type: 'list'
```

User classes are hashable by identity by default. If you define `__eq__`, Python sets `__hash__` to `None` (unhashable)
unless you define it too; `@dataclass(frozen=True)` generates a matching pair.

## Defensive copies in APIs

A class that stores a list it was given shares it with the caller, so the caller can change your object's state from
outside. Copy at the boundary when that matters:

```python
class Team:
    def __init__(self, members: list[str]) -> None:
        self._members = list(members)     # our own copy

    def members(self) -> tuple[str, ...]:
        return tuple(self._members)       # callers get a read-only view
```

## Compared with C++

C++ copies by default (assignment calls a copy constructor) and adds **move** semantics to avoid expensive copies of
temporaries. Python shares by default, so moves are unnecessary: passing or returning a big list costs one reference.
The cost moves elsewhere: you must remember to copy when you need independence.

> [!question]- `a = [[1], [2]]; b = list(a); b.append([3]); b[0].append(9)`. What is a?
> [[1, 9], [2]]. Appending to b changes only b's outer list, but b[0] is the same inner list as a[0].

## Key takeaways

- Assignment shares; slicing, `list()`, `.copy()` and `copy.copy` make shallow copies; `copy.deepcopy` copies everything.
- Shallow copies share inner objects: a problem only when those are mutable.
- Immutable objects never need copying; tuples are fully immutable only if their contents are.
- Dict keys and set members must be hashable; define `__hash__` with `__eq__` (or use a frozen dataclass).
- Copy at API boundaries when callers mustn't change your object's state.
