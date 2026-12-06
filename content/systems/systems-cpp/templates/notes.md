---
id: templates
version: 1
---

# Templates

Templates let you write code once for many types: `std::vector<T>`, `std::max`, `std::sort` are all templates. Interviewers ask
how they work (instantiation), what they cost, how they compare with virtual functions, and occasionally to write a small generic
function or class.

## Function templates

```cpp
template <typename T>
T largest(const std::vector<T>& v) {
    T best = v[0];
    for (const T& x : v)
        if (best < x) best = x;
    return best;
}

largest(std::vector<int>{3, 9, 4});            // T deduced as int
largest(std::vector<std::string>{"fig", "kiwi"});   // T deduced as std::string
```

**Type deduction**: the compiler infers `T` from the arguments. Each argument must deduce the same `T`: `std::max(3, 4.5)` fails
because one says `int` and the other `double`; write `std::max<double>(3, 4.5)` to choose explicitly.

## Class templates

```cpp
template <typename T, int Capacity>
class RingBuffer {
    T items[Capacity];
    int head = 0, count = 0;
public:
    bool push(const T& x) {
        if (count == Capacity) return false;
        items[(head + count) % Capacity] = x;
        count++;
        return true;
    }
    // ...
};

RingBuffer<double, 8> samples;
```

Template parameters can be types (`typename T`) or compile-time values (`int Capacity`).

## Instantiation

A template isn't code until it's used. When you write `largest<int>`, the compiler **instantiates** it: it generates a separate
function with `T` replaced by `int`, type-checks it and compiles it. `largest<std::string>` is another, independent function.

Consequences:

- **Zero run-time overhead**: each instantiation is ordinary code for that type, and can be fully inlined and optimised.
- **Compile-time cost**: every instantiation must be compiled; heavy template use slows builds.
- **Code size**: many instantiations mean more machine code ("code bloat").
- **Definitions in headers**: the compiler needs the template's full definition wherever it instantiates it, so templates usually live
  entirely in header files.
- Errors appear only when instantiating with a type that lacks something the template uses (like `<`).

## Templates vs virtual functions

Both let one piece of code work with different types:

|                              | Templates (static polymorphism)                              | Virtual functions (dynamic polymorphism) |
| ---------------------------- | ------------------------------------------------------------ | ---------------------------------------- |
| Chosen                       | At compile time                                              | At run time                              |
| Call cost                    | Direct, inlinable                                            | Indirect through the vtable              |
| Mixed types in one container | No: `vector<Circle>` and `vector<Square>` are separate types | Yes: `vector<unique_ptr<Shape>>`         |
| Code size                    | One copy per type                                            | One copy                                 |
| Requirements on types        | Implicit (whatever the code uses), or concepts               | An explicit base class                   |

Use templates when types are known at compile time and speed matters (containers, algorithms); use virtual functions when the
concrete type is decided at run time (plugins, heterogeneous collections).

## Concepts (C++20)

A **concept** names the requirements a template places on its types, so mismatches produce a clear error at the call site:

```cpp
template <typename T>
concept Comparable = requires(T a, T b) { { a < b } -> std::convertible_to<bool>; };

template <Comparable T>
T largest(const std::vector<T>& v);
```

Calling `largest` with a type that has no `<` now reports "constraints not satisfied: Comparable", instead of pages of errors from
inside the function body.

## Reading template errors

Template errors can be long because the compiler reports the whole chain of instantiations. Read them by:

1. finding the **first** error line (the rest are often consequences);
2. finding the **instantiation** line in your own code ("required from here");
3. asking which operation the type lacks (no `operator<`, not copyable, wrong argument type).

> [!question]- Why can't you usually put a template's definition in a .cpp file and only its declaration in the header?
> Other files instantiate the template with their own types and need the full definition to generate that code.

## Key takeaways

- Function templates deduce types from arguments; class templates take type and value parameters.
- Each instantiation is separate generated code: fast at run time, slower to compile, larger binaries; definitions live in headers.
- Templates are compile-time polymorphism (inlinable, one type per container); virtual functions are run-time polymorphism.
- C++20 concepts state requirements and give clear errors.
- Read template errors from the first error and the "required from here" line in your code.
