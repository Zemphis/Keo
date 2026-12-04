---
id: arrays-basics
version: 1
---

# Arrays and strings

Almost every interview problem starts with an array or a string. In C++ that means `std::vector` and
`std::string`, which are both **contiguous** blocks of memory. Knowing what that layout makes cheap and what it
makes expensive lets you predict the cost of your code before you run it.

## Contiguous memory

A `std::vector<int>` stores its elements side by side. To find `v[i]`, the program computes
`start + i * sizeof(int)`, so indexing is $O(1)$ no matter how large the vector is. Walking through the elements in
order is also fast in practice, because neighbouring elements share cache lines.

`std::string` works the same way for characters: `s[i]` is $O(1)$, and `s.size()` is stored, not counted.

| Operation                    | Cost             | Why                              |
| ---------------------------- | ---------------- | -------------------------------- |
| `v[i]`, `v.back()`           | $O(1)$           | Address arithmetic               |
| `v.push_back(x)`             | $O(1)$ amortized | Occasionally regrows, see below  |
| `v.pop_back()`               | $O(1)$           | Nothing moves                    |
| `v.insert(v.begin() + i, x)` | $O(n - i)$       | Every later element shifts right |
| `v.erase(v.begin() + i)`     | $O(n - i)$       | Every later element shifts left  |
| Search for a value           | $O(n)$           | Must check elements one by one   |

The pattern: changes at the **back** are cheap, changes near the **front** are expensive.

## Growing a vector

When `push_back` runs out of room, the vector allocates a bigger block (typically about twice the size), copies
everything over and frees the old block. That copy is $O(n)$, but it happens so rarely that the average cost per
`push_back` is still $O(1)$; this is called _amortized_ constant time. If you know the final size in advance, call
`v.reserve(n)` to skip the regrowing.

> [!warning] Pointers and iterators go stale
> Regrowing moves the elements, so any pointer, reference or iterator into the vector becomes invalid after a
> `push_back` that reallocates. Don't hold `&v[0]` across insertions.

## Iterating safely

The classic bug is an off-by-one. Valid indices run from `0` to `v.size() - 1`:

```cpp
for (size_t i = 0; i < v.size(); ++i) { /* uses v[i] */ }
```

When the loop compares neighbours, start at 1 so `v[i - 1]` exists:

```cpp
int increases = 0;
for (size_t i = 1; i < v.size(); ++i)
    if (v[i] > v[i - 1]) ++increases;
```

`v.size()` is unsigned. If `v` is empty, `v.size() - 1` wraps around to a huge number, so a loop like
`for (size_t i = 0; i < v.size() - 1; ++i)` reads far out of bounds. Starting at 1 and comparing with `i - 1`
avoids that trap.

> [!tip] The single-pass scan
> Many array problems can be solved by walking the array once while keeping a little state: the best answer so
> far, the length of the current run, the previous element. Before reaching for nested loops, ask what you would
> need to remember to answer the question in one pass. That turns $O(n^2)$ into $O(n)$ with $O(1)$ extra space.

## Building strings

Appending with `s += c` or `s += other` is amortized $O(1)$ per character, like `push_back`. But `s = s + t` builds a
brand-new string every time, so doing it in a loop costs $O(n^2)$ overall. Prefer `+=`, and `reserve` when you know
the length.

Inserting at the front (`s.insert(0, ...)`) shifts every character. If you need to build a string backwards, append
in reverse order and call `std::reverse(s.begin(), s.end())` once at the end.

> [!example] Counting runs in a string
> To compress `"aaabcc"` into `"a3b1c2"`, scan once, track the current character and its count, and append to the
> output whenever the character changes. One pass, no nested loops.

## Key takeaways

- `std::vector` and `std::string` are contiguous: $O(1)$ indexing, fast in-order scans.
- Work at the back is cheap; inserting or erasing near the front shifts elements and costs $O(n)$.
- `push_back` and `+=` are amortized $O(1)$; `reserve` avoids regrowing when you know the size.
- Watch indices: compare neighbours with `i - 1` starting from `i = 1`, and never compute `v.size() - 1` on an
  empty vector.
- Many problems need only one pass and a few variables of state.
