---
id: ood-principles
version: 1
---

# Object-oriented principles

Object-oriented design is about deciding which objects exist, what each is responsible for, and how they depend on each other,
so that code stays easy to change. Interviewers test the vocabulary (encapsulation, polymorphism, SOLID) and, more importantly,
whether you can apply it to a small design.

## The three pillars, in C++

**Encapsulation**: an object hides its data and exposes operations that keep it valid.

```cpp
class Account {
public:
    bool withdraw(long long cents) {
        if (cents <= 0 || cents > balance_) return false;   // invariant: balance never negative
        balance_ -= cents;
        return true;
    }
    long long balance() const { return balance_; }
private:
    long long balance_ = 0;
};
```

Nobody outside can set `balance_` to -500, because they can't touch it.

**Inheritance**: a derived class reuses and extends a base class (`class Savings : public Account`). It models "is-a".

**Polymorphism**: code written against a base type works with any derived type, and calls the right behaviour at run time through
**virtual functions**.

```cpp
struct Shape {
    virtual double area() const = 0;   // pure virtual: Shape is abstract
    virtual ~Shape() = default;        // virtual destructor for safe deletion through Shape*
};
struct Square : Shape { double s; explicit Square(double s) : s(s) {} double area() const override { return s * s; } };
struct Circle : Shape { double r; explicit Circle(double r) : r(r) {} double area() const override { return 3.14159 * r * r; } };

double total(const std::vector<const Shape*>& shapes) {
    double sum = 0;
    for (const Shape* sh : shapes) sum += sh->area();   // calls Square::area or Circle::area
    return sum;
}
```

Without `virtual`, `sh->area()` would call the base version chosen at compile time.

## Composition over inheritance

Inheritance couples the derived class tightly to the base: changes to the base ripple down, and deep hierarchies get rigid ("is a
`FlyingSwimmingDuck` a `FlyingDuck` or a `SwimmingDuck`?"). **Composition** builds objects from parts they **have**:

```cpp
class Robot {
    std::function<void()> move;      // a behaviour the robot has, swappable at run time
public:
    explicit Robot(std::function<void()> m) : move(std::move(m)) {}
    void step() { move(); }
};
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
- After: `OrderService` takes an `OrderRepo&` (an abstract interface) in its constructor; production passes a database version,
  tests pass an in-memory one.

## Designing to interfaces

In C++ an **interface** is an abstract base class with only pure virtual functions (and a virtual destructor). Code that depends
on interfaces can swap implementations, be tested with fakes, and grow without editing callers.

> [!question]- A Bird base class has fly(). Penguin derives from Bird. Which principle is under strain?
> Liskov substitution: code expecting any Bird to fly breaks for penguins. Split the interface (a separate Flyer) instead.

## Key takeaways

- Encapsulation guards invariants; inheritance models is-a; polymorphism dispatches through virtual functions.
- Base classes used polymorphically need a virtual destructor.
- Prefer composition for reuse; use inheritance for real is-a relationships with shared interfaces.
- SOLID: one reason to change, extend without modifying, substitutable subtypes, small interfaces, depend on abstractions.
