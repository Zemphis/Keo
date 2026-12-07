---
id: pointers-and-references
version: 1
---

# Names, objects and references

Python has no pointers you can do arithmetic on, yet every variable behaves like a reference. Most "Python is weird"
bugs (a list that changes behind your back, a default argument that remembers old calls) come from not knowing what a
name actually is. Interviewers probe this with short predict-the-output questions.

## Names point at objects

A **name** (a variable) is a label attached to an **object**. Assignment never copies; it makes the name point at an
object.

```python
a = [1, 2, 3]
b = a            # b and a now name the same list
b.append(4)
print(a)         # [1, 2, 3, 4]
```

There is one list and two names for it. This sharing is called **aliasing**.

## Identity vs equality

- `a == b` asks whether the **values** are equal (it calls `__eq__`).
- `a is b` asks whether they are the **same object**; `id(a)` is a number that identifies the object while it lives.

```python
x = [1, 2]
y = [1, 2]
print(x == y, x is y)   # True False: equal values, two different lists
```

Use `is` only for singletons such as `None` (`if node is None:`). Comparing numbers or strings with `is` sometimes
appears to work because CPython caches small ints and some strings, but that's an implementation detail.

## Mutable vs immutable

Some objects can change in place (**mutable**: `list`, `dict`, `set`, most user classes); others can't (**immutable**:
`int`, `float`, `str`, `tuple`, `frozenset`). The difference decides what `+=` does:

```python
n = 5
m = n
n += 1           # ints can't change, so n is rebound to a new object 6
print(m)         # 5

xs = [1]
ys = xs
xs += [2]        # lists change in place: += extends the same list
print(ys)        # [1, 2]
```

For an immutable object, `+=` builds a new object and **rebinds** the name. For a list, `+=` **mutates** the object,
so every alias sees it.

## How arguments are passed

Python passes **object references** ("call by sharing"). The parameter is a new name for the caller's object:

- **mutating** the object inside the function (`lst.append(x)`, `d[k] = v`) is visible to the caller;
- **rebinding** the parameter (`lst = [0]`) only changes the local name; the caller's variable is untouched.

```python
def f(lst: list[int]) -> None:
    lst.append(99)    # the caller sees this
    lst = [0]         # the caller doesn't see this: only the local name moves
```

There's no way to make a function rebind the caller's variable; return the new value instead.

## Aliasing bugs to know

- **Mutable default arguments** are created once, when the function is defined:
  `def add(x, seen=[])` keeps one list across calls. Use `seen=None` and create the list inside.
- **Repeated rows**: `[[0] * 3] * 2` repeats one inner list twice; build with `[[0] * 3 for _ in range(2)]`.
- **Shared state in objects**: storing a caller's list as an attribute means later changes by the caller show up
  inside your object. Copy it if that matters (the copying lesson covers how).

## `None`, the absent value

`None` is the single object meaning "no value", like a null pointer. Functions without a `return` give `None`. Using it
as if it were an object raises `AttributeError: 'NoneType' object has no attribute ...`; test with `is None`.

## Compared with C++

A Python name is closest to a C++ pointer that can never be dangling and is dereferenced automatically: assignment
copies the pointer, not the object. There are no references-to-locals that outlive their frame, no pointer arithmetic,
and no manual freeing; an object lives as long as something refers to it.

> [!question]- `t = (1, [2])` then `t[1].append(3)`. Does this work, and what is t?
> It works: the tuple is immutable, but the list inside it is a separate, mutable object. t is (1, [2, 3]).

## Key takeaways

- Assignment binds a name to an object; it never copies. Two names can share one object.
- `==` compares values, `is` compares identity; use `is` for `None`.
- `+=` rebinds immutable objects and mutates mutable ones.
- Arguments are object references: mutation is visible to the caller, rebinding isn't.
- Watch for mutable default arguments and repeated inner lists.
