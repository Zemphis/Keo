---
id: monotonic-stack-pattern
version: 1
---

# Recognising monotonic stacks

A monotonic stack keeps indices whose values are sorted (all increasing or all decreasing) from bottom to top. When a new
element would break the order, the elements it beats are popped, and at that moment each popped element learns
something: "this is my next greater element", "my span ends here". It answers a family of questions in $O(n)$ that look
like they need $O(n^2)$.

## The cues

- "For each element, find the **next** (or previous) **greater** (or smaller) element."
- "How many days until a warmer day?", "how far back does this price dominate?" (spans).
- "Largest rectangle in a histogram", "the nearest taller building to the left".
- "Sum over **all subarrays** of their minimum (or maximum)": each element's **contribution**.

The common thread: for each position you need the nearest position on one side that beats it.

## The template

Next greater element to the right, storing indices:

```cpp
std::vector<int> nextGreater(n, -1);
std::vector<int> st;                       // indices; their values decrease from bottom to top
for (int i = 0; i < n; i++) {
    while (!st.empty() && a[st.back()] < a[i]) {
        nextGreater[st.back()] = i;        // a[i] is the first value to beat a[st.back()]
        st.pop_back();
    }
    st.push_back(i);
}
```

Indices left on the stack at the end have no next greater element.

**Amortized O(n)**: each index is pushed once and popped at most once, so the inner `while` runs at most $n$ times in
total, even though one iteration can pop many.

## The four variants

| Want             | Stack keeps values | Pop while                                                               |
| ---------------- | ------------------ | ----------------------------------------------------------------------- |
| next **greater** | decreasing         | `a[top] < a[i]`                                                         |
| next **smaller** | increasing         | `a[top] > a[i]`                                                         |
| previous greater | decreasing         | pop while `a[top] <= a[i]`; then the top (if any) is the answer for `i` |
| previous smaller | increasing         | pop while `a[top] >= a[i]`; then the top is the answer for `i`          |

"Next" answers are recorded for the **popped** elements; "previous" answers are read from the **top after popping**, for
the new element.

## Strict or not?

Whether equal values pop each other decides whether "greater" means `>` or `>=`. When counting contributions over all
subarrays, use strict on one side and non-strict on the other, so a subarray whose minimum appears twice is credited to
exactly one of them, not both or neither.

## Circular arrays

For "next greater going around the end", loop `i` from `0` to `2n - 1` and use `i % n`; push indices only on the first
pass. The second pass gives elements near the end a chance to find a greater element near the start.

> [!question]- For [2, 1, 5], what is the stack (of values) just before 5 arrives, and what does 5 pop?
> [2, 1] (decreasing). 5 pops 1 and then 2, so both have next greater 5.

## Key takeaways

- Cues: next/previous greater or smaller, spans, histogram areas, sums of subarray minima/maxima.
- Keep a stack of indices with monotonic values; pop while the new element breaks the order.
- Next-element answers go to popped indices; previous-element answers come from the top after popping.
- Each index is pushed and popped once: $O(n)$ amortized.
- Mix strict and non-strict comparisons to avoid double counting ties; loop twice for circular arrays.
