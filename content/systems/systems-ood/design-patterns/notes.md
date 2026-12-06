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

```cpp
class Config {
public:
    static Config& instance() { static Config c; return c; }   // created once, thread-safely
    Config(const Config&) = delete;
    Config& operator=(const Config&) = delete;
private:
    Config() = default;
};
```

**When not to**: usually. A singleton is global state in disguise: it hides dependencies, couples everything to one instance and
makes tests interfere with each other. Prefer creating one instance at startup and **passing it** to whoever needs it.

## Factory

**Problem**: callers need an object but shouldn't know (or decide) which concrete class to build.

```cpp
std::unique_ptr<Parser> makeParser(const std::string& ext) {
    if (ext == "csv") return std::make_unique<CsvParser>();
    if (ext == "json") return std::make_unique<JsonParser>();
    return nullptr;
}
```

**When not to**: when there's only one concrete class and no sign of more; a constructor call is clearer.

## Strategy

**Problem**: an algorithm varies (pricing rules, route planning, compression), and you want to choose or swap it without editing
the code that uses it.

```cpp
struct ShippingCost { virtual double cost(double kg) const = 0; virtual ~ShippingCost() = default; };
struct Flat : ShippingCost { double cost(double) const override { return 5; } };
struct ByWeight : ShippingCost { double cost(double kg) const override { return 2 * kg; } };

double checkout(double kg, const ShippingCost& rule) { return rule.cost(kg); }
```

In modern C++ a `std::function` often serves as a lightweight strategy. **When not to**: when there's only one algorithm.

## Observer

**Problem**: when one object changes, an open-ended set of others must react, without the subject knowing who they are (UI
updates, event notifications).

```cpp
class Thermostat {
    std::vector<std::function<void(int)>> listeners;
public:
    void subscribe(std::function<void(int)> f) { listeners.push_back(std::move(f)); }
    void set(int temp) { for (auto& f : listeners) f(temp); }
};
```

**When not to**: when there's one fixed listener (call it directly), or when event chains become hard to follow. Watch for
observers that outlive what they reference, and for unsubscribing.

## Decorator

**Problem**: add responsibilities to an object (compression, encryption, logging) in flexible combinations, without a subclass
for every combination.

```cpp
struct Stream { virtual void write(const std::string& s) = 0; virtual ~Stream() = default; };
struct Compressed : Stream {
    Stream& inner;
    explicit Compressed(Stream& s) : inner(s) {}
    void write(const std::string& s) override { inner.write(compress(s)); }
};
```

A decorator implements the same interface and wraps another instance, so wrappers stack: `Compressed(Encrypted(file))`.
**When not to**: when only one fixed combination is ever needed.

## Adapter

**Problem**: an existing class has the wrong interface for the code that wants to use it (a third-party payment SDK, a legacy
module). An adapter implements the interface you need by translating calls to the one you have.

**When not to**: when you control both sides and can simply change one.

## Builder

**Problem**: an object has many optional parts, and a constructor with ten parameters is unreadable and error-prone.

```cpp
auto req = HttpRequest::Builder("https://api.example.com/items")
               .method("POST").header("Accept", "application/json").timeoutMs(500).build();
```

**When not to**: for objects with a few required fields; a constructor or designated initialisers are simpler.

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
