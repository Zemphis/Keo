---
id: span-counting
version: 1
---

# Spans and circular arrays

Two extensions of the next-greater idea come up often. **Spans** look backwards: "for how many consecutive days, ending
today, was the price at most today's price?". **Circular arrays** wrap around: "on a circular track, which checkpoint is the
next one higher than this?". Both keep the same monotonic stack; only what you read and how you loop changes.

## Previous greater and spans

The **span** of day `i` is the number of consecutive days ending at `i` whose values are at most `a[i]`. It ends just after
the **previous strictly greater** element. To find previous-greater elements, scan left to right, pop everything that is
**not greater** than the new value (they can never be anyone's previous greater from now on, since `a[i]` is closer and at
least as big), then read the top:

```cpp
std::vector<int> span(n), st;                    // st: indices, values strictly decreasing upward
for (int i = 0; i < n; i++) {
    while (!st.empty() && a[st.back()] <= a[i]) st.pop_back();
    int prevGreater = st.empty() ? -1 : st.back();
    span[i] = i - prevGreater;                   // days prevGreater+1 .. i
    st.push_back(i);
}
```

The difference from the "next" version: the answer for `i` is read from the **top after popping**, not assigned to the popped
elements.

## Circular arrays

On a circle, the element after the last is the first. Looking for the next greater element **going around** means elements
near the end may find their answer near the start. Simulate two laps:

```cpp
std::vector<int> nextIdx(n, -1), st;
for (int k = 0; k < 2 * n; k++) {
    int i = k % n;
    while (!st.empty() && a[st.back()] < a[i]) {
        nextIdx[st.back()] = i;                  // index on the circle
        st.pop_back();
    }
    if (k < n) st.push_back(i);                  // push only during the first lap
}
```

Pushing only in the first lap ensures each index waits once; the second lap only answers. Anything still waiting after two
laps is a maximum of the whole circle (no strictly greater element anywhere), so its answer stays `-1`. Still $O(n)$: $2n$
iterations, each index pushed and popped at most once.

## Choosing comparisons

| Question                         | Pop while        | Read answer                |
| -------------------------------- | ---------------- | -------------------------- |
| next greater (strict)            | `a[top] < a[i]`  | for popped elements        |
| previous greater (strict), spans | `a[top] <= a[i]` | top after popping, for `i` |
| next smaller (strict)            | `a[top] > a[i]`  | for popped elements        |
| previous smaller (strict)        | `a[top] >= a[i]` | top after popping, for `i` |

## Uses

- Stock spans and "how long has this been the record".
- Visibility: "how many buildings to the left can this one see over?".
- Circular schedules, round tables, wrap-around tracks.

> [!question]- On the circle [3, 8, 1, 5], which index is the next strictly higher point after index 3 (value 5)?
> Index 1 (value 8): going around, after 5 comes 3, which is lower, then 8.

## Key takeaways

- Spans end just after the previous strictly greater element; pop `<=`, then read the top.
- "Previous" answers are read from the top after popping; "next" answers are assigned to popped elements.
- Circular next-greater: loop $2n$ times with `i % n`, pushing only on the first lap.
- Everything stays $O(n)$ because each index is pushed and popped once.
