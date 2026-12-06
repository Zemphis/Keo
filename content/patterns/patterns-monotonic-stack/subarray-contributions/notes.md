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

```cpp
// prevLess[i]: index of the previous element < a[i] (or -1)
// nextLessEq[i]: index of the next element <= a[i] (or n)
std::vector<int> prevLess(n), nextLessEq(n), st;
for (int i = 0; i < n; i++) {
    while (!st.empty() && a[st.back()] >= a[i]) st.pop_back();
    prevLess[i] = st.empty() ? -1 : st.back();
    st.push_back(i);
}
st.clear();
for (int i = n - 1; i >= 0; i--) {
    while (!st.empty() && a[st.back()] > a[i]) st.pop_back();
    nextLessEq[i] = st.empty() ? n : st.back();
    st.push_back(i);
}
long long total = 0;
for (int i = 0; i < n; i++)
    total += (long long)a[i] * (i - prevLess[i]) * (nextLessEq[i] - i);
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
that is $2.5 \times 10^{18}$, close to the `long long` limit of about $9.2 \times 10^{18}$. Multiply in `long long` and
check the constraints to be sure the total fits.

> [!question]- In [3, 1, 2], in how many subarrays is 1 the minimum?
> 4: `[1]`, `[3, 1]`, `[1, 2]` and `[3, 1, 2]`. left = 2 choices, right = 2 choices.

## Key takeaways

- Swap the sum: each element contributes value × (number of subarrays where it is the min or max).
- That number is (i − previous boundary) × (next boundary − i), found with monotonic stacks.
- Break ties with strict comparison on one side and non-strict on the other.
- Sum of (max − min) = sum of maxima − sum of minima.
- The same boundaries give the largest histogram rectangle; use `long long` throughout.
