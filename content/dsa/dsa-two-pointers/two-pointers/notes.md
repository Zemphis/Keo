---
id: two-pointers
version: 1
---

# Two pointers

Many array problems have an obvious $O(n^2)$ solution that checks every pair. The two-pointer technique gets the same
answer in $O(n)$ by keeping two indices and moving one of them at every step, never backwards. The trick is knowing
which pointer to move, and being able to explain why moving it can't skip the answer.

## Opposite ends on sorted data

Put `l` at the start and `r` at the end of a **sorted** array, and move them toward each other. The classic use is
finding a pair with a given sum:

```cpp
bool hasPairWithSum(const std::vector<int>& a, int target) {
    int l = 0, r = (int)a.size() - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return true;
        if (s < target) l++;   // need a bigger sum
        else r--;              // need a smaller sum
    }
    return false;
}
```

**Why no pair is skipped.** If `a[l] + a[r] < target`, then `a[l]` paired with anything at or left of `r` is also too
small, because those values are at most `a[r]`. So `a[l]` can't be part of any remaining answer and it is safe to
discard it with `l++`. The symmetric argument justifies `r--`. Each step discards one element for good, so the loop
runs at most $n$ times.

The same shape checks palindromes (compare `s[l]` and `s[r]`, move both inward) and reverses arrays in place (swap,
move both).

## Same direction: read and write pointers

The second variant moves both pointers left to right. A **read** pointer visits every element; a **write** pointer
marks where the next kept element goes. Everything before `write` is the finished result.

```cpp
// Remove every zero, keeping the order of the rest, in place.
int write = 0;
for (int read = 0; read < (int)a.size(); read++)
    if (a[read] != 0)
        a[write++] = a[read];
a.resize(write);   // drop the leftover tail
```

Because `write <= read` always holds, writing never overwrites an element that hasn't been read yet. This is how you
filter, deduplicate a sorted array, or compact data with $O(1)$ extra space. The decision to keep an element may depend
on the element **and** on what has already been written, for example comparing with `a[write - 1]`, the last kept
value.

> [!tip] State the invariant
> "Everything in `a[0..write)` is the answer for `a[0..read)`." Saying this out loud makes the loop body almost
> write itself and convinces the interviewer it's correct.

## Choosing the variant

| Situation                                          | Variant                     |
| -------------------------------------------------- | --------------------------- |
| Sorted input, looking for a pair or comparing ends | opposite ends               |
| Symmetry: palindromes, reversing                   | opposite ends               |
| Filter, deduplicate, compact in place              | read/write (same direction) |
| Merging two sorted arrays                          | one pointer per array       |

> [!warning] Sorting first changes the cost
> If the input isn't sorted, sorting costs $O(n \log n)$ and loses the original positions. That's fine when the
> problem only asks for values, not when it asks for indices.

> [!question]- Why does `while (l < r)` use `<` and not `<=`?
> When `l == r` the two pointers sit on the same element, and a pair needs two different elements.

## Key takeaways

- Two pointers replace an $O(n^2)$ pair scan with an $O(n)$ walk where each step discards an element forever.
- Opposite ends on sorted data: move `l` up when the sum is too small, `r` down when it is too large.
- Read/write pointers compact an array in place; `a[0..write)` always holds the result so far.
- Justify every move: explain why the discarded element can't be part of an answer.
