---
id: copy-and-move
version: 1
---

# Copy and move semantics

C++ copies objects by default: passing by value, returning, inserting into containers. For a class that owns a resource (heap
memory, a file), a careless copy is either a bug (two owners) or slow (duplicating megabytes). **Move semantics** let an object hand
its resources to another cheaply. Interviewers ask about the rule of three/five/zero, what `std::move` really does, and when
copies are elided.

## Copy constructor and copy assignment

```cpp
class Buffer {
    size_t n;
    int* data;
public:
    explicit Buffer(size_t n) : n(n), data(new int[n]()) {}
    ~Buffer() { delete[] data; }

    Buffer(const Buffer& o) : n(o.n), data(new int[o.n]) {              // copy constructor: deep copy
        std::copy(o.data, o.data + n, data);
    }
    Buffer& operator=(const Buffer& o) {                                   // copy assignment
        if (this != &o) {
            int* fresh = new int[o.n];
            std::copy(o.data, o.data + o.n, fresh);
            delete[] data;
            data = fresh; n = o.n;
        }
        return *this;
    }
};
```

## Shallow vs deep copy

The compiler-generated copy copies each member. For `int* data` that copies the **pointer**, not the array: a **shallow copy**. Both
objects then point to the same memory, and both destructors delete it: a double free. A **deep copy** allocates new memory and
copies the contents, as above.

## Rvalues and std::move

- An **lvalue** has a name and an address (`b`, `v[3]`).
- An **rvalue** is a temporary about to disappear (`Buffer(10)`, the result of `a + b`, a function's returned value).

An rvalue reference `Buffer&&` binds to rvalues: objects nobody else will use, whose resources can be **stolen**.

`std::move(x)` doesn't move anything. It's a **cast** to an rvalue reference, saying "you may steal from x". The actual move happens
only if the receiving overload is a move constructor or move assignment. After being moved from, `x` is in a valid but unspecified
state: you may assign to it or destroy it, but don't rely on its value.

## Move constructor and move assignment

```cpp
Buffer(Buffer&& o) noexcept : n(o.n), data(o.data) {   // steal the pointer
    o.data = nullptr; o.n = 0;                          // leave the source safely empty
}
Buffer& operator=(Buffer&& o) noexcept {
    if (this != &o) { delete[] data; data = o.data; n = o.n; o.data = nullptr; o.n = 0; }
    return *this;
}
```

A move is $O(1)$ (copying a pointer and a size) instead of $O(n)$. Mark moves `noexcept`: `std::vector` only moves elements during
reallocation if the move constructor can't throw; otherwise it copies them to stay safe.

## The rule of three, five and zero

- **Rule of three**: if a class needs a custom destructor, copy constructor or copy assignment, it almost certainly needs all three
  (it manages a resource).
- **Rule of five**: add the move constructor and move assignment for efficiency.
- **Rule of zero**: better still, don't manage raw resources at all. Hold a `std::vector<int>` or `std::unique_ptr<int[]>` instead of
  `int*`, and the compiler-generated copy, move and destructor are all correct automatically.

## Return value optimisation

```cpp
Buffer make() { return Buffer(1000); }   // no copy, no move: constructed directly in the caller
Buffer b = make();
```

Since C++17, returning a temporary (a prvalue) is **guaranteed** to construct directly in the destination (copy elision). Returning a
named local (`Buffer r(1000); return r;`) is usually elided too (named RVO), and if not, it's **moved** automatically.

So `return std::move(r);` is a **pessimisation**: it turns `r` into an rvalue reference expression, which disables named RVO and forces
a move. Just write `return r;`.

## When moves happen

- Initialising from a temporary: `Buffer b = Buffer(10);` (elided), `v.push_back(Buffer(10));` (moved into the vector).
- Explicit `std::move` of a local you no longer need: `v.push_back(std::move(b));`.
- Returning locals, as above.
- `std::swap`, sorting and container growth move elements around.

> [!question]- After auto s2 = std::move(s1); with strings, what can you do with s1?
> Destroy it or assign a new value to it. Its contents are valid but unspecified (in practice usually empty).

## Key takeaways

- The default copy is member-wise: shallow for raw pointers, which leads to double frees. Resource owners need deep copies.
- std::move is a cast that permits stealing; the move constructor or assignment does the actual work.
- Moves steal resources in O(1) and leave the source valid but unspecified; mark them noexcept.
- Rule of three/five for resource owners; rule of zero (use RAII members) is better.
- Returned temporaries are elided; named locals are elided or moved; return std::move(local) hurts.
