---
id: virtual-functions
version: 1
---

# Dynamic dispatch and duck typing

In Python every method call is decided at run time by looking the name up on the object. That makes overriding
effortless, and it means an object's **behaviour** matters more than its class. Interviews test how lookup works
(`super()`, the method resolution order), abstract classes, and the special methods that let your classes plug into
Python's built-ins.

## How a method call is resolved

`obj.method()` looks up `method` on the object, then on its class, then on the base classes in a fixed order, the
**method resolution order** (MRO). The first match wins.

```python
class Animal:
    def speak(self) -> str:
        return "..."
    def intro(self) -> str:
        return "I say " + self.speak()      # looked up on self at run time

class Dog(Animal):
    def speak(self) -> str:                 # overrides Animal.speak
        return "woof"

print(Dog().intro())                        # I say woof
```

Because lookup starts at the object's own class, every method can be overridden; there is no `virtual` keyword. Even
`intro`, written in `Animal`, calls `Dog.speak`.

## super() and the MRO

`super().method()` calls the **next** class in the MRO, usually the parent. Use it to extend rather than replace:

```python
class Puppy(Dog):
    def speak(self) -> str:
        return super().speak() + "!"        # Dog.speak, then add to it
```

With multiple inheritance, the MRO (see `Puppy.__mro__`) is a single list that visits each class once, children before
parents. `super()` follows that list, which is why every class in a cooperative hierarchy should call it.

## Abstract base classes

An **abstract** base class declares methods that subclasses must provide:

```python
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...

class Square(Shape):
    def __init__(self, s: float) -> None:
        self.s = s
    def area(self) -> float:
        return self.s ** 2
```

`Shape()` raises `TypeError`, and so does creating a subclass that forgot to implement `area`. The check happens when an
instance is created, not when a method is missing at call time.

## Duck typing and protocols

"If it walks like a duck and quacks like a duck, it's a duck." A function that calls `x.read()` works with **any**
object that has a `read` method; no common base class is needed. `typing.Protocol` writes such an expectation down for
type checkers:

```python
from typing import Protocol

class Readable(Protocol):
    def read(self) -> str: ...

def first_line(src: Readable) -> str:      # files, sockets, test fakes...
    return src.read().split("\n")[0]
```

## Special methods

Python's built-ins call **special methods** ("dunder" methods), so defining them makes your class work everywhere:

| You write          | Python calls                  |
| ------------------ | ----------------------------- |
| `len(x)`           | `x.__len__()`                 |
| `for item in x`    | `x.__iter__()`                |
| `x == y`           | `x.__eq__(y)`                 |
| `x < y`, `sorted`  | `x.__lt__(y)`                 |
| `print(x)`         | `x.__str__()` (or `__repr__`) |
| `x in s`, dict key | `x.__hash__()` and `__eq__`   |

`@dataclass(order=True)` or `functools.total_ordering` generate several of these for you.

## The cost of dynamic lookup

Each attribute access is a dictionary lookup (instance, then class, then bases), which is part of why Python method
calls are slow compared to C++'s one indirect jump through a vtable. `__slots__ = ("x", "y")` replaces the per-instance
dict with fixed slots, saving memory and a little time for classes with many instances. In hot loops, binding a method to
a local (`push = heap.append`) avoids repeated lookups.

> [!question]- A base class method calls self.helper(). A subclass overrides helper. Which version runs?
> The subclass's: lookup starts at the object's class, so the override is found first, even from base-class code.

## Key takeaways

- Method calls are resolved at run time through the MRO; every method can be overridden.
- `super()` calls the next class in the MRO; use it to extend a method.
- `abc.ABC` and `@abstractmethod` make classes that can't be instantiated until every abstract method is implemented.
- Duck typing: behaviour, not class, decides what works; `Protocol` documents it for type checkers.
- Special methods (`__len__`, `__iter__`, `__eq__`, `__lt__`, `__hash__`) connect classes to built-ins.
