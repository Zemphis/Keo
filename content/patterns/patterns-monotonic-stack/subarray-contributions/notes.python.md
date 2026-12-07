---
id: subarray-contributions
version: 1
---

# Contribution of each element

"Sum, over all subarrays, of the subarray's minimum" looks like it needs $O(n^2)$ subarrays at least. Flip the question:
instead of asking "what is this subarray's minimum?", ask "**in how many subarrays is this element the minimum?**". Each
element then contributes `value × count`, and the counts come from previous-smaller and next-smaller boundaries, which a
monotonic stack finds in $O(n)$.

## Counting the subarrays an element "owns"

Element `i` is the minimum of subarray `[l, r]` when `l <= i <= r` and nothing in `[l, r]` is smaller. So `l` can extend
left until just after the previous smaller element, and `r` right until just before the next smaller element:

- `left[i]` = `i - prevSmaller(i)` choices for `l`;
- `right[i]` = `nextSmaller(i) - i` choices for `r`;
- element `i` is the minimum of `left[i] * right[i]` subarrays.

$$\sum_{\text{subarrays}} \min = \sum_i a[i] \cdot \text{left}[i] \cdot \text{right}[i].$$

## Ties: strict on one side

If the minimum value appears twice in a subarray, which copy "owns" it? If both sides use strict comparisons, both copies
claim it (double counting); if both are non-strict, neither does. Fix it by breaking ties consistently: the **previous**
boundary stops at a value **strictly smaller**, the **next** boundary stops at a value **smaller or equal**. Then a
subarray whose minimum value appears several times is owned by exactly one copy, the rightmost one: copies further left
are cut off by their next-smaller-or-equal boundary, while the rightmost copy's left boundary passes over equal values.

```python
# prev_less[i]: index of the previous element < a[i] (or -1)
# next_less_eq[i]: index of the next element <= a[i] (or n)
prev_less, next_less_eq, st = [-1] * n, [n] * n, []
for i in range(n):
    while st and a[st[-1]] >= a[i]:
        st.pop()
    prev_less[i] = st[-1] if st else -1
    st.append(i)
st.clear()
for i in range(n - 1, -1, -1):
    while st and a[st[-1]] > a[i]:
        st.pop()
    next_less_eq[i] = st[-1] if st else n
    st.append(i)
total = sum(a[i] * (i - prev_less[i]) * (next_less_eq[i] - i) for i in range(n))
```

## Maximums, and differences

The same works for maximums with the comparisons flipped (previous **greater**, next **greater-or-equal**). Because sums
split, "sum over subarrays of (max − min)" is simply (sum of maxima) − (sum of minima): two passes of the same technique.

## The histogram connection

"Largest rectangle under a histogram" is the same idea with a different combination: for each bar, the widest rectangle of
that height spans from just after its previous smaller bar to just before its next smaller bar, so its area is
`height × (next − prev − 1)`. Take the maximum instead of the sum.

## Overflow

A single element's count can reach about $n^2/4$ ($2.5 \times 10^9$ for $n = 10^5$); multiplied by a value up to $10^9$
that is $2.5 \times 10^{18}$, past what a 32-bit integer (or a C++ `int`) holds. Python integers grow as needed, so the
products and the total stay exact; if the problem asks for the answer modulo $M$, reduce as you go.

> [!question]- In [3, 1, 2], in how many subarrays is 1 the minimum?
> 4: `[1]`, `[3, 1]`, `[1, 2]` and `[3, 1, 2]`. left = 2 choices, right = 2 choices.

## Key takeaways

- Swap the sum: each element contributes value × (number of subarrays where it is the min or max).
- That number is (i − previous boundary) × (next boundary − i), found with monotonic stacks.
- Break ties with strict comparison on one side and non-strict on the other.
- Sum of (max − min) = sum of maxima − sum of minima.
- The same boundaries give the largest histogram rectangle.
