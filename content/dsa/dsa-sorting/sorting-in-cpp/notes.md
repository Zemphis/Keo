---
id: sorting-in-cpp
version: 1
---

# Sorting in C++

In interviews you rarely implement a sort; you call one, usually with a custom ordering, and then exploit the sorted
order. Knowing the library calls, how to write comparators correctly, and which problems become easy once the data is
sorted is worth more than any hand-written sort.

## The library calls

| Call                         | What it does                                             | Cost           | Stable |
| ---------------------------- | -------------------------------------------------------- | -------------- | ------ |
| `std::sort(b, e)`            | sorts the range                                          | $O(n \log n)$  | no     |
| `std::stable_sort(b, e)`     | sorts, keeping equal elements in order                   | $O(n \log n)$  | yes    |
| `std::partial_sort(b, m, e)` | puts the smallest `m - b` elements, sorted, at the front | $O(n \log k)$  | no     |
| `std::nth_element(b, m, e)`  | puts the right element at `m`, partitions around it      | $O(n)$ average | no     |

All take an optional comparator as the last argument. `std::sort(a.begin(), a.end(), std::greater<int>())` sorts in
descending order.

## Comparators

A comparator `cmp(x, y)` answers one question: **should `x` come before `y`?** Lambdas are the usual way to write one:

```cpp
// Sort words by length, shortest first.
std::sort(words.begin(), words.end(), [](const std::string& a, const std::string& b) {
    return a.size() < b.size();
});
```

Take parameters by `const&` to avoid copying strings on every comparison.

## Sorting by several keys

Compare the first key; only if it ties, compare the second; and so on.

```cpp
struct Player { std::string name; int score; };
std::sort(ps.begin(), ps.end(), [](const Player& a, const Player& b) {
    if (a.score != b.score) return a.score > b.score;   // higher score first
    return a.name < b.name;                             // then alphabetical
});
```

`std::tie` builds tuples that compare lexicographically, which is shorter for ascending keys:
`return std::tie(a.age, a.name) < std::tie(b.age, b.name);`. For a descending key inside a tie, swap which side it comes
from: `std::tie(b.score, a.name) < std::tie(a.score, b.name)` sorts score descending, then name ascending.

## The strict weak ordering rule

A comparator must behave like `<`, never like `<=`. In particular `cmp(x, x)` must be `false`.

```cpp
std::sort(a.begin(), a.end(), [](int x, int y) { return x <= y; });   // WRONG: undefined behaviour
```

Breaking the rule is **undefined behaviour**: wrong orders, or even reading outside the array and crashing, typically
only on inputs with many equal elements. This is a classic hidden-test failure.

## Sorting indices

When the data lives in several parallel vectors, sort a vector of **indices** instead of moving the data:

```cpp
std::vector<int> idx(n);
std::iota(idx.begin(), idx.end(), 0);                    // 0, 1, ..., n-1
std::sort(idx.begin(), idx.end(), [&](int i, int j) { return scores[i] < scores[j]; });
```

The lambda captures the vectors by reference (`[&]`). This also keeps the original positions available.

## Sorting as a first step

Sorting costs $O(n \log n)$ and often makes the rest of the problem linear or logarithmic:

- **two pointers** for pairs with a target sum;
- **binary search** for lookups and counting values in a range;
- **greedy** choices such as "always take the interval that ends first";
- grouping equal elements next to each other (duplicates, anagrams after sorting letters).

> [!question]- Is `[](int a, int b) { return a > b; }` a valid comparator?
> Yes. `>` is a strict ordering (`a > a` is false), and it sorts in descending order.

## Key takeaways

- `sort` (not stable), `stable_sort`, `partial_sort`, `nth_element`; all accept a comparator.
- A comparator returns whether `x` goes before `y`; compare keys in priority order, falling through on ties.
- Use `<`-like comparisons only: a `<=` comparator is undefined behaviour.
- Sort a vector of indices when data lives in parallel vectors or positions matter.
- Sorting first often unlocks two pointers, binary search or a greedy pass.
