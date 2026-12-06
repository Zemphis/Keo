## Intuition

There are about $n^2/2$ periods, too many to list. But the sum of swings splits:

$$\sum (\max - \min) = \sum \max - \sum \min.$$

And a sum of maxima can be computed by **contribution**: for each day `i`, count the periods in which it is the designated
maximum, and add `prices[i]` times that count. The count is (choices of start) × (choices of end), and the boundaries come
from monotonic stacks.

## Counting periods where day i is the maximum

- `prev` = index of the previous day with a **strictly greater** price (or −1);
- `next` = index of the next day with a **greater or equal** price (or n);
- day `i` is the designated maximum of `(i - prev) × (next - i)` periods.

The strict/non-strict mix means that when the maximum value appears several times in a period, the period is credited to
exactly one of those days, the rightmost copy: copies further left have their `next` boundary at the following equal price.

Sum of minima: apply the same function to the negated prices; the maximum of negated values is minus the minimum. So the
answer is `sumOfMaxima(prices) + sumOfMaxima(-prices)`.

## Why it's correct

Fix a period with maximum value `m`, and let `i` be the **rightmost** day in it with price `m`. Every earlier day of the
period is at most `m`, so the previous strictly greater day lies before the period's start; every later day of the period is
strictly less than `m`, so the next greater-or-equal day lies after its end. So the period is one of the
`(i - prev) × (next - i)` periods counted for `i`. For any other day `j` with price `m` in the period, `i` is a
greater-or-equal day after `j` inside the period, so the period is not counted for `j`. Every period is counted exactly
once, with its maximum.

## Complexity

- Time: $O(n)$: four stack passes in total.
- Space: $O(n)$.

## Common mistakes

Strict comparisons on both sides, which credits a period with a repeated extreme to every copy, inflating both totals.
Multiplying `int` values, which overflows long before the `long long` total does.

```cpp
long long sumOfMaxima(const vector<long long>& a) {
    int n = a.size();
    vector<int> prevGreater(n), nextGreaterEq(n), st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && a[st.back()] <= a[i]) st.pop_back();
        prevGreater[i] = st.empty() ? -1 : st.back();
        st.push_back(i);
    }
    st.clear();
    for (int i = n - 1; i >= 0; i--) {
        while (!st.empty() && a[st.back()] < a[i]) st.pop_back();
        nextGreaterEq[i] = st.empty() ? n : st.back();
        st.push_back(i);
    }
    long long total = 0;
    for (int i = 0; i < n; i++) total += a[i] * (i - prevGreater[i]) * (long long)(nextGreaterEq[i] - i);
    return total;
}

long long totalVolatility(const vector<int>& prices) {
    vector<long long> a(prices.begin(), prices.end()), neg(prices.size());
    for (size_t i = 0; i < a.size(); i++) neg[i] = -a[i];
    return sumOfMaxima(a) + sumOfMaxima(neg);
}
```
