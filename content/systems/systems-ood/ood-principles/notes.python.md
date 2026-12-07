---
id: ood-principles
version: 1
---

# Object-oriented principles

Object-oriented design is about deciding which objects exist, what each is responsible for, and how they depend on each other,
so that code stays easy to change. Interviewers test the vocabulary (encapsulation, polymorphism, SOLID) and, more importantly,
whether you can apply it to a small design.

## The three pillars, in Python

**Encapsulation**: an object hides its data and exposes operations that keep it valid.

```python
class Account:
    def __init__(self) -> None:
        self._balance = 0                      # leading underscore: "private by convention"

    def withdraw(self, cents: int) -> bool:
        if cents <= 0 or cents > self._balance:
            return False                       # invariant: balance never negative
        self._balance -= cents
        return True

    @property
    def balance(self) -> int:                  # read-only from outside
        return self._balance
```

Python doesn't enforce privacy: the leading underscore in `_balance` is a convention meaning "don't touch from outside",
and the read-only `balance` property is the public face. Respecting the convention is what keeps the invariant.

**Inheritance**: a derived class reuses and extends a base class (`class Savings(Account):`). It models "is-a".

**Polymorphism**: code written against a base type works with any derived type, and calls the right behaviour at run time. In Python
every method is looked up at run time, so every method is overridable (C++ needs `virtual` for this).

```python
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...               # abstract: Shape() raises TypeError

class Square(Shape):
    def __init__(self, s: float) -> None:
        self.s = s
    def area(self) -> float:
        return self.s * self.s

class Circle(Shape):
    def __init__(self, r: float) -> None:
        self.r = r
    def area(self) -> float:
        return 3.14159 * self.r * self.r

def total(shapes: list[Shape]) -> float:
    return sum(sh.area() for sh in shapes)     # calls Square.area or Circle.area
```

`abc.ABC` with `@abstractmethod` makes the base class abstract: forgetting to implement `area` in a subclass is caught
when you try to create an instance. Duck typing means `total` would also accept any object with an `area()` method.

## Composition over inheritance

Inheritance couples the derived class tightly to the base: changes to the base ripple down, and deep hierarchies get rigid ("is a
`FlyingSwimmingDuck` a `FlyingDuck` or a `SwimmingDuck`?"). **Composition** builds objects from parts they **have**:

```python
from typing import Callable

class Robot:
    def __init__(self, move: Callable[[], None]) -> None:
        self.move = move                       # a behaviour the robot has, swappable at run time

    def step(self) -> None:
        self.move()
```

Use inheritance for genuine "is-a" relationships with shared interfaces; prefer composition for reusing behaviour.

## SOLID

**S: Single responsibility.** A class should have one reason to change.

- Before: `Report` computes figures, formats HTML and emails it.
- After: `ReportCalculator`, `HtmlFormatter`, `Mailer`. A new format no longer touches the calculation.

**O: Open/closed.** Open for extension, closed for modification: add behaviour by adding code, not editing working code.

- Before: `price()` has a `switch` on customer type that grows with every new type.
- After: a `PricingRule` interface; each customer type is a new class.

**L: Liskov substitution.** A derived class must work anywhere its base is expected, without surprises.

- Classic violation: `Square` deriving from a `Rectangle` with independent `setWidth`/`setHeight`; code that sets the width and
  expects the height unchanged breaks for squares. Fix: don't make one inherit from the other.

**I: Interface segregation.** Clients shouldn't depend on methods they don't use.

- Before: one `Device` interface with `print`, `scan` and `fax`; a simple printer must stub out `fax`.
- After: small `Printer`, `Scanner`, `Fax` interfaces; a device implements the ones it supports.

**D: Dependency inversion.** High-level code depends on abstractions, not concrete classes.

- Before: `OrderService` creates a `MySqlOrderRepo` inside itself.
- After: `OrderService` takes an `OrderRepo` (an abstract interface) in its constructor; production passes a database version,
  tests pass an in-memory one.

## Designing to interfaces

In Python an **interface** is an abstract base class with only abstract methods, or a `typing.Protocol` that any class with
the right methods satisfies without inheriting from it. Code that depends
on interfaces can swap implementations, be tested with fakes, and grow without editing callers.

> [!question]- A Bird base class has fly(). Penguin derives from Bird. Which principle is under strain?
> Liskov substitution: code expecting any Bird to fly breaks for penguins. Split the interface (a separate Flyer) instead.

## Key takeaways

- Encapsulation guards invariants (by convention in Python); inheritance models is-a; polymorphism dispatches at run time.
- Abstract base classes (`abc.ABC`, `@abstractmethod`) or `Protocol`s declare interfaces.
- Prefer composition for reuse; use inheritance for real is-a relationships with shared interfaces.
- SOLID: one reason to change, extend without modifying, substitutable subtypes, small interfaces, depend on abstractions.
