---
id: big-o
version: 1
---

# Big-O notation

Big-O describes how the **running time** (or memory) of an algorithm grows as the input size $n$ grows. It ignores constants and lower-order terms, so $3n^2 + 5n + 7$ is simply $O(n^2)$.

> [!tip] Rule of thumb
> Count the loops over the input. One loop is usually $O(n)$; a loop inside a loop is usually $O(n^2)$.

## Common classes

| Class         | Name         | Example             |
| ------------- | ------------ | ------------------- |
| $O(1)$        | Constant     | Index into an array |
| $O(\log n)$   | Logarithmic  | Binary search       |
| $O(n)$        | Linear       | Sum a vector        |
| $O(n \log n)$ | Linearithmic | `std::sort`         |
| $O(n^2)$      | Quadratic    | Compare every pair  |

## An example in C++

```cpp
#include <vector>

// O(n^2): every pair (i, j) is checked once.
bool hasDuplicate(const std::vector<int>& a) {
    for (size_t i = 0; i < a.size(); ++i)
        for (size_t j = i + 1; j < a.size(); ++j)
            if (a[i] == a[j]) return true;
    return false;
}
```

The inner loop runs $\sum_{i=0}^{n-1}(n - i - 1) = \frac{n(n-1)}{2}$ times, which is $O(n^2)$.

> [!warning]
> Big-O is an _upper bound_ on growth, not a stopwatch. An $O(n)$ algorithm with a huge constant can be slower than an $O(n \log n)$ one for small inputs.

> [!question]- Why do we drop the base of the logarithm?
> Because $\log_a n = \frac{\log_b n}{\log_b a}$, and $\frac{1}{\log_b a}$ is just a constant factor.

- [x] Know the common classes
- [ ] Analyze nested loops
