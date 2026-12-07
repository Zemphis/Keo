---
id: design-patterns
version: 1
---

# Design patterns

Design patterns are named solutions to problems that recur in object-oriented code. Knowing them gives you a shared vocabulary
("make the pricing a strategy") and ready-made shapes for design interviews. Equally important is knowing when **not** to use
one: a pattern applied without its problem is just extra indirection.

## Singleton

**Problem**: exactly one instance of something must exist and be reachable globally (a configuration, a logger).

```python
# config.py: a module is imported once, so a module-level object is Python's natural singleton
class Config:
    ...

config = Config()       # everyone does `from config import config`
```

**When not to**: usually. A singleton is global state in disguise: it hides dependencies, couples everything to one instance and
makes tests interfere with each other. Prefer creating one instance at startup and **passing it** to whoever needs it.

## Factory

**Problem**: callers need an object but shouldn't know (or decide) which concrete class to build.

```python
def make_parser(ext: str) -> Parser | None:
    parsers = {"csv": CsvParser, "json": JsonParser}
    cls = parsers.get(ext)
    return cls() if cls else None
```

**When not to**: when there's only one concrete class and no sign of more; a constructor call is clearer.

## Strategy

**Problem**: an algorithm varies (pricing rules, route planning, compression), and you want to choose or swap it without editing
the code that uses it.

```python
from typing import Protocol

class ShippingCost(Protocol):
    def cost(self, kg: float) -> float: ...

class Flat:
    def cost(self, kg: float) -> float:
        return 5

class ByWeight:
    def cost(self, kg: float) -> float:
        return 2 * kg

def checkout(kg: float, rule: ShippingCost) -> float:
    return rule.cost(kg)
```

In Python a plain function often serves as a lightweight strategy: pass `rule=lambda kg: 2 * kg`. **When not to**: when there's only one algorithm.

## Observer

**Problem**: when one object changes, an open-ended set of others must react, without the subject knowing who they are (UI
updates, event notifications).

```python
from typing import Callable

class Thermostat:
    def __init__(self) -> None:
        self.listeners: list[Callable[[int], None]] = []

    def subscribe(self, f: Callable[[int], None]) -> None:
        self.listeners.append(f)

    def set(self, temp: int) -> None:
        for f in self.listeners:
            f(temp)
```

**When not to**: when there's one fixed listener (call it directly), or when event chains become hard to follow. Watch for
observers that outlive what they reference, and for unsubscribing.

## Decorator

**Problem**: add responsibilities to an object (compression, encryption, logging) in flexible combinations, without a subclass
for every combination.

```python
class Stream(Protocol):
    def write(self, s: str) -> None: ...

class Compressed:
    def __init__(self, inner: Stream) -> None:
        self.inner = inner

    def write(self, s: str) -> None:
        self.inner.write(compress(s))
```

A decorator implements the same interface and wraps another instance, so wrappers stack: `Compressed(Encrypted(file))`.
(Python's `@decorator` syntax is a related idea for functions: a wrapper that adds behaviour around a call.)
**When not to**: when only one fixed combination is ever needed.

## Adapter

**Problem**: an existing class has the wrong interface for the code that wants to use it (a third-party payment SDK, a legacy
module). An adapter implements the interface you need by translating calls to the one you have.

**When not to**: when you control both sides and can simply change one.

## Builder

**Problem**: an object has many optional parts, and a constructor with ten parameters is unreadable and error-prone.

```python
req = (HttpRequest.Builder("https://api.example.com/items")
       .method("POST").header("Accept", "application/json").timeout_ms(500).build())
```

**When not to**: usually, in Python. Keyword arguments with defaults (or a `@dataclass`) already make
`HttpRequest(url, method="POST", timeout_ms=500)` readable; a builder helps only when construction has real steps or
validation between them.

## Summary

| Pattern   | Solves                                     |
| --------- | ------------------------------------------ |
| Singleton | One global instance (often better avoided) |
| Factory   | Choosing which class to create             |
| Strategy  | Swappable algorithms                       |
| Observer  | Notifying many listeners of changes        |
| Decorator | Stacking extra behaviour around an object  |
| Adapter   | Making an incompatible interface fit       |
| Builder   | Constructing complex objects step by step  |

> [!question]- Discounts differ for students, members and holiday sales, and new kinds appear often. Which pattern fits?
> Strategy: each discount rule is a class (or function) behind one interface, chosen at run time.

## Key takeaways

- Each pattern has a problem; use it only when that problem is present.
- Singleton hides global state; prefer passing a single instance explicitly.
- Factory chooses classes; strategy swaps algorithms; observer broadcasts changes.
- Decorator stacks behaviour behind the same interface; adapter translates interfaces; builder tames many optional parameters.
