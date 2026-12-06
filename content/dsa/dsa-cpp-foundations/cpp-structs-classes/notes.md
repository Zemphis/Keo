---
id: cpp-structs-classes
version: 1
---

# Structs, classes and references

Real data comes in groups: a point has an x and a y, a booking has a guest, a room and dates. C++ lets you bundle related values
(and the functions that work on them) into your own types. This lesson covers just enough to write and read the small types that
appear in solutions.

## Structs: grouping data

```cpp
struct Point {
    int x = 0;          // default member values
    int y = 0;
};

Point p;                // x = 0, y = 0
p.x = 3;
Point q{5, -2};         // x = 5, y = -2
std::vector<Point> path = {{0, 0}, {1, 2}};
```

Members are accessed with a dot. Structs can be stored in vectors, passed to functions and returned like any other value.

## Member functions and constructors

A type can carry its own behaviour:

```cpp
struct Rect {
    int w, h;
    Rect(int width, int height) : w(width), h(height) {}   // constructor with an initialiser list
    int area() const { return w * h; }                        // const: doesn't change the Rect
    void grow(int d) { w += d; h += d; }
};

Rect r(3, 4);
std::cout << r.area();   // 12
r.grow(1);               // now 4 × 5
```

- A **constructor** has the type's name and no return type; it sets up a new object.
- A **const member function** promises not to modify the object, so it can be called on `const` objects and through
  `const&` parameters.

## class vs struct, public vs private

`class` and `struct` are almost identical: members of a `struct` are **public** by default, members of a `class` are **private**
by default. Private members can only be touched by the type's own functions.

```cpp
class Counter {
public:
    void add() { count_++; }
    int value() const { return count_; }
private:
    int count_ = 0;     // nobody outside can set it to -5
};
```

Convention: `struct` for plain bundles of data, `class` when the type protects a rule about its data.

## References: another name for an object

A reference is an alias: `int& r = x;` makes `r` another name for `x`, so changing `r` changes `x`. References are how functions
modify their arguments, and, with `const`, how they read large objects without copying them:

```cpp
void shift(Point& p, int dx) { p.x += dx; }          // changes the caller's point
int lengthSquared(const Point& p) { return p.x * p.x + p.y * p.y; }   // reads without copying

Point a{1, 1};
Point b = a;      // b is a separate copy
Point& c = a;     // c IS a
c.x = 9;          // a.x is now 9; b.x is still 1
```

Passing by value copies the whole object; for a struct holding a big vector that's expensive.

## std::pair and returning several values

```cpp
#include <utility>

std::pair<int, int> minAndMax(const std::vector<int>& v) {
    int lo = v[0], hi = v[0];
    for (int x : v) { if (x < lo) lo = x; if (x > hi) hi = x; }
    return {lo, hi};
}

auto [lo, hi] = minAndMax({4, 9, 2});   // lo = 2, hi = 9
std::pair<std::string, int> entry = {"ana", 3};
std::cout << entry.first << entry.second;
```

Pairs compare first by `.first`, then by `.second`, which makes sorting pairs convenient. For more than two values, or when the
names matter, define a small struct.

> [!question]- Point b = a; then b.x = 7. Does a.x change?
> No. b is a copy. Only a reference (Point& b = a) would make them the same object.

## Key takeaways

- A struct groups named values; give members default values.
- Constructors set up objects; const member functions don't modify them.
- struct members are public by default, class members private; use class to protect invariants.
- A reference is another name for an existing object; T& to modify, const T& to read without copying.
- std::pair (with .first and .second, and structured bindings) returns two values; a struct names more.
