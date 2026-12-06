---
id: pointers-and-references
version: 1
---

# Pointers and references

Pointers and references both let code refer to an object without copying it. They differ in syntax and rules, and choosing the
right one, plus the right `const`, is basic C++ fluency that interviewers check quickly. Most C++ memory bugs also start here.

## Pointer vs reference

```cpp
int x = 5, y = 9;

int* p = &x;    // p holds x's address
*p = 6;         // x is now 6
p = &y;         // p now points to y: pointers can be re-pointed
p = nullptr;    // or point at nothing

int& r = x;     // r is another name for x
r = 7;          // x is now 7
r = y;          // copies y's value into x; r still refers to x
```

|                 | Pointer                                                     | Reference                               |
| --------------- | ----------------------------------------------------------- | --------------------------------------- |
| Can be null     | Yes (`nullptr`)                                             | No; must be bound at creation           |
| Can be re-bound | Yes                                                         | No; it always refers to the same object |
| Syntax          | `*p` to access, `&x` to take an address, `p->m` for members | Used like the object itself             |
| Arithmetic      | Yes, over arrays                                            | No                                      |

Use a **reference** when there's always an object and it won't change; use a **pointer** when "no object" is a valid state or when
you need to re-point.

## const in its positions

Read declarations right to left:

```cpp
const int* a;        // pointer to const int: can't change *a, can re-point a
int* const b = &x;   // const pointer to int: can change *b, can't re-point b
const int* const c = &x;   // neither
const int& d = x;    // reference to const: read-only view of x
```

## Passing parameters

| Style                     | Copies? | Can modify the caller's object? | Use for                                                              |
| ------------------------- | ------- | ------------------------------- | -------------------------------------------------------------------- |
| `void f(Widget w)`        | Yes     | No                              | Small types (int, double), or when you need your own copy            |
| `void f(const Widget& w)` | No      | No                              | Large types you only read: the default for strings, vectors, structs |
| `void f(Widget& w)`       | No      | Yes                             | Output parameters, in-place modification                             |
| `void f(Widget* w)`       | No      | Yes                             | When "no object" (nullptr) is a valid argument                       |

Passing a `std::vector<int>` with a million elements by value copies four megabytes on every call; by `const&` it copies nothing.

## Pointer arithmetic

For an array, a pointer can step over elements: `p + i` points `i` **elements** ahead (not bytes), and `*(p + i)` is `p[i]`.

```cpp
int a[] = {10, 20, 30, 40};
int* p = a;          // points to a[0]
std::cout << *(p + 2) << " " << p[3] << " " << (&a[3] - p);   // 30 40 3
```

Stepping outside the array (except to one past the end, without dereferencing) is undefined behaviour.

## Dangling pointers and references

A pointer or reference **dangles** when the object it refers to is gone:

```cpp
int& bad() { int local = 3; return local; }       // local dies when bad() returns
int* worse() { int local = 3; return &local; }   // same problem
```

Other sources: pointers into a `std::vector` after it reallocates (pushing past its capacity), pointers to deleted heap objects,
references to temporaries that have been destroyed. Using a dangling pointer is undefined behaviour: it may appear to work, crash,
or corrupt data later.

## nullptr

Use `nullptr`, not `0` or `NULL`. It has its own type, so overloads like `f(int)` and `f(char*)` pick the pointer version, and it
reads unambiguously. Check pointers that may be null before dereferencing them.

> [!question]- What does const int* p allow?
> Re-pointing p to another int, but not changing the int through p.

## Key takeaways

- Pointers can be null and re-pointed; references can't, and act as another name for one object.
- Read const right to left: const int* is a pointer to const; int* const is a const pointer.
- Pass large read-only objects by const&, small ones by value, modifiable ones by & (or * if null is allowed).
- p + i moves i elements; leaving the array is undefined behaviour.
- Never return references or pointers to locals; beware vector reallocation; use nullptr.
