---
id: virtual-functions
version: 1
---

# Virtual functions and vtables

Virtual functions are how C++ chooses, at run time, which override to call through a base pointer or reference. Interviewers ask
how that works underneath, what it costs, and about the classic traps: missing virtual destructors and object slicing.

## Static vs dynamic dispatch

```cpp
struct Base {
    void hello() const { std::cout << "Base::hello"; }          // non-virtual: chosen at compile time
    virtual void greet() const { std::cout << "Base::greet"; }  // virtual: chosen at run time
    virtual ~Base() = default;
};
struct Derived : Base {
    void hello() const { std::cout << "Derived::hello"; }       // hides, doesn't override
    void greet() const override { std::cout << "Derived::greet"; }
};

Derived d;
Base& b = d;
b.hello();   // Base::hello   (static type is Base)
b.greet();   // Derived::greet (dynamic type is Derived)
```

## How it works: vtables and vptrs

- For each class with virtual functions, the compiler builds a **vtable**: a table of function pointers, one slot per virtual
  function, pointing to that class's version.
- Each **object** of such a class carries a hidden **vptr** pointing to its class's vtable, set by the constructor.
- A virtual call `b.greet()` becomes: load the vptr from the object, load the slot for `greet`, call through that pointer.

|         | Per class  | Per object                 |
| ------- | ---------- | -------------------------- |
| Storage | One vtable | One vptr (usually 8 bytes) |

## The cost

- An extra pointer per object, and two dependent memory loads per call.
- Virtual calls usually **can't be inlined** (the target isn't known at compile time), which blocks further optimisations. This
  matters in tight loops over millions of small objects; elsewhere it's negligible.
- The compiler can sometimes **devirtualise** when it can prove the dynamic type, and `final` helps it.

## Virtual destructors

```cpp
Base* p = new Derived();
delete p;    // if ~Base is not virtual: undefined behaviour; Derived's destructor never runs
```

Any class meant to be deleted through a base pointer needs a **virtual destructor**. Rule of thumb: if a class has any virtual
function, give it a virtual destructor.

## Object slicing

Copying a derived object **into a base object** (not a pointer or reference) keeps only the base part:

```cpp
Derived d;
Base copy = d;       // sliced: copy is a plain Base
copy.greet();        // Base::greet
std::vector<Base> v; v.push_back(d);   // also sliced
```

Polymorphism needs **pointers or references**: `std::vector<std::unique_ptr<Base>>`, `const Base&` parameters.

## Pure virtual functions and abstract classes

`virtual void draw() const = 0;` declares a function without an implementation. A class with at least one pure virtual function is
**abstract**: it can't be instantiated, only derived from. Derived classes must override every pure virtual function to be
concrete. Interfaces in C++ are abstract classes with only pure virtual functions.

## override and final

- `override` asks the compiler to check that the function really overrides a base virtual function. Without it, a typo or a
  mismatched `const` silently creates a **new** function instead.
- `final` on a function forbids further overriding; on a class, forbids deriving from it. Both let the compiler devirtualise.

## Calling virtual functions in constructors and destructors

During `Base`'s constructor, the object is still only a `Base` (the vptr points to `Base`'s vtable), so virtual calls go to
`Base`'s versions, never the derived ones. The same holds in destructors, in reverse.

> [!question]- Why does a virtual call usually cost more than a normal call?
> It loads the vptr and the vtable slot before calling, and the compiler usually can't inline it.

## Key takeaways

- Virtual functions dispatch on the dynamic type through a vtable (per class) and a vptr (per object).
- Costs: one pointer per object, indirect calls, lost inlining; matters mainly in hot loops.
- Polymorphic base classes need virtual destructors.
- Copying a derived object into a base object slices it; use pointers or references.
- Pure virtual functions make abstract classes; use override always and final where appropriate.
- Virtual calls inside constructors and destructors don't reach derived overrides.
