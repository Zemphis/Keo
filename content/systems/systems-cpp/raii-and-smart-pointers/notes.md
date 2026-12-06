---
id: raii-and-smart-pointers
version: 1
---

# RAII and smart pointers

C++ has no garbage collector. Instead it has something more general: objects whose **destructors run automatically** at a known
moment. **RAII** (Resource Acquisition Is Initialisation) ties every resource (memory, files, locks, sockets) to an object's
lifetime, so cleanup can't be forgotten. Smart pointers apply RAII to heap memory, and knowing which one to use is a standard
interview topic.

## What goes wrong with new and delete

```cpp
void process() {
    Widget* w = new Widget();
    if (!w->ready()) return;      // leak: delete never runs
    use(w);
    delete w;
}
```

- **Leaks**: an early return (or any skipped path) misses the `delete`.
- **Double delete**: two owners both delete the same pointer.
- **Use after free**: something still uses the pointer after `delete`.
- **Mismatched forms**: `new[]` must be paired with `delete[]`.

## RAII

Acquire the resource in a constructor; release it in the destructor. Since destructors run whenever an object goes out of scope,
on **every** path out, the release can't be skipped.

```cpp
class File {
    std::FILE* f;
public:
    explicit File(const char* path) : f(std::fopen(path, "r")) {}
    ~File() { if (f) std::fclose(f); }
    File(const File&) = delete;              // one owner only
    File& operator=(const File&) = delete;
};
```

`std::vector`, `std::string`, `std::lock_guard` and smart pointers are all RAII types.

## Construction and destruction order

- Members are constructed in **declaration order** (before the constructor body runs) and destroyed in **reverse** order.
- Base classes are constructed before derived ones and destroyed after.
- Local objects are destroyed in **reverse order of construction** when their scope ends.

## std::unique_ptr: sole ownership

```cpp
auto w = std::make_unique<Widget>(42);   // owns the Widget
w->run();
std::unique_ptr<Widget> v = std::move(w);  // ownership moves; w is now null
// the Widget is deleted when v goes out of scope
```

- Exactly one owner; it can't be copied, only **moved**.
- Zero overhead compared with a raw pointer.
- The default choice for owning heap objects: factories return it, containers hold it (`std::vector<std::unique_ptr<Shape>>`).

## std::shared_ptr: shared ownership

```cpp
auto a = std::make_shared<Widget>(7);
auto b = a;                 // both own it; use_count() == 2
a.reset();                  // use_count() == 1
// deleted when the last owner (b) goes away
```

- A **reference count**, stored in a control block, tracks owners; the object is deleted when it drops to zero.
- Costs: the control block, and **atomic** increments and decrements on every copy (thread-safe counting), so copying is not free.
- Use it only when ownership is genuinely shared and lifetimes can't be arranged otherwise.

## Cycles and std::weak_ptr

Two objects holding `shared_ptr`s to each other keep each other's counts above zero forever: a **leak**, even after everything
else lets go.

```cpp
struct Node {
    std::shared_ptr<Node> next;
    std::weak_ptr<Node> prev;   // doesn't own: breaks the cycle
};
```

A `weak_ptr` observes without owning. To use it, call `lock()`, which returns a `shared_ptr` (null if the object is already gone).
Typical uses: back-pointers to parents, caches, observers.

## make_unique and make_shared

Prefer them over `new`: no raw `new` in your code, no chance of a leak between allocation and taking ownership, and `make_shared`
allocates the object and its control block in one allocation.

## Which pointer when

| Situation                                                           | Use                      |
| ------------------------------------------------------------------- | ------------------------ |
| Non-owning access to an object someone else owns                    | Raw pointer or reference |
| Sole owner of a heap object                                         | `std::unique_ptr`        |
| Several owners, no clear single lifetime                            | `std::shared_ptr`        |
| Observing a shared object without keeping it alive; breaking cycles | `std::weak_ptr`          |

> [!question]- Why can't a unique_ptr be copied?
> Two copies would both believe they own the object and both delete it. Moving transfers ownership instead.

## Key takeaways

- RAII ties resources to object lifetimes; destructors release them on every path.
- Members are built in declaration order and destroyed in reverse; locals are destroyed in reverse order of construction.
- unique_ptr: one owner, move-only, no overhead, the default. shared_ptr: reference-counted, with atomic costs.
- shared_ptr cycles leak; break them with weak_ptr and use lock() to access.
- Prefer make_unique and make_shared to raw new.
