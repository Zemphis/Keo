---
id: templates
version: 1
---

# Duck typing and type hints

C++ writes generic code with templates, checked when the code is compiled. Python gets generic code for free, because
any function works with any object that supports the operations it uses. Type hints then describe those expectations so
tools (and readers) can check them, without changing what runs.

## Generic by default

```python
def largest(items):
    best = items[0]
    for x in items[1:]:
        if x > best:
            best = x
    return best

largest([3, 9, 4])          # 9
largest(["pear", "fig"])    # 'pear'
```

One function serves ints, strings, or any type with `>`. Nothing is generated per type, and a wrong type fails only
when the bad operation actually runs (`largest([1, "a"])` raises `TypeError` at the comparison).

## Type hints

Hints annotate what a function expects and returns:

```python
from typing import Optional

def find(names: list[str], target: str) -> Optional[int]:   # or: int | None
    for i, n in enumerate(names):
        if n == target:
            return i
    return None
```

Common forms: `list[int]`, `dict[str, int]`, `tuple[int, str]`, `set[str]`, `int | None` (also `Optional[int]`),
`int | str` (also `Union[int, str]`), `Callable[[int], bool]`.

**Hints are not enforced at run time.** `find(42, 7)` runs and fails (or silently misbehaves) like unannotated code.
They're checked by separate tools, `mypy` or `pyright`, and by editors as you type.

## Generic types with TypeVar

To say "returns the same type it receives", use a **type variable**:

```python
from typing import TypeVar, Generic

T = TypeVar("T")

def first(items: list[T]) -> T:
    return items[0]

class Stack(Generic[T]):
    def __init__(self) -> None:
        self._items: list[T] = []
    def push(self, x: T) -> None:
        self._items.append(x)
    def pop(self) -> T:
        return self._items.pop()
```

A checker now knows `first(["a"])` is a `str` and that `Stack[int]().push("x")` is a mistake. (Python 3.12+ also accepts
the shorter `def first[T](items: list[T]) -> T:`.)

## Structural types with Protocol

`typing.Protocol` describes "anything with these methods", the type-hint form of duck typing, much like a C++20 concept
describes what a template argument must support:

```python
from typing import Protocol

class Comparable(Protocol):
    def __lt__(self, other, /) -> bool: ...

C = TypeVar("C", bound=Comparable)

def smallest(items: list[C]) -> C:
    return min(items)
```

No class needs to inherit from `Comparable`; having `__lt__` is enough.

## What checkers catch, and what they don't

Checkers catch calling a function with the wrong types, forgetting that a value may be `None`, misspelt attributes, and
wrong return types, before the code runs. They don't catch logic errors, and they trust anything typed `Any` or left
unannotated. Hints cost nothing at run time beyond storing them.

## Compared with C++ templates

| C++ templates                           | Python                                           |
| --------------------------------------- | ------------------------------------------------ |
| Code generated per type at compile time | One function object, works on any type           |
| Errors at compile time (long messages)  | Errors at run time, or earlier from a checker    |
| Concepts constrain template arguments   | Protocols and bounded TypeVars, checked by tools |
| No run-time cost for dispatch           | Every operation is looked up at run time         |

> [!question]- A function is annotated `def area(r: float) -> float` and called as area("3"). What happens?
> Python runs it anyway; it fails inside with a TypeError when the string is used in arithmetic. mypy would have flagged the
> call before running.

## Key takeaways

- Python functions are generic by default (duck typing); errors appear when an unsupported operation runs.
- Type hints (`list[int]`, `int | None`, `Callable`) document intent and are checked by tools like mypy, not at run time.
- `TypeVar` and `Generic` express "same type in, same type out" and generic classes.
- `Protocol` describes structural types: any class with the right methods fits.
