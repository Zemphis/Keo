---
id: big-o
version: 1
---

# Big-O notation

Big-O describes how the work an algorithm does **grows** as its input grows. It doesn't tell you how many
milliseconds a function takes; it tells you what happens when the input gets ten or a thousand times bigger. In an
interview, stating the time and space complexity of your solution is expected, and it's often how you decide
between two approaches before writing any code.

## What Big-O measures

Let $n$ be the size of the input, such as the length of a list. Count the basic steps the algorithm performs as a
function of $n$, then keep only the part that dominates for large $n$:

- Drop constant factors: $3n$ becomes $O(n)$.
- Drop lower-order terms: $n^2 + 5n + 7$ becomes $O(n^2)$.

Why is that allowed? Because for large inputs the biggest term wins. At $n = 10{,}000$, $n^2$ is $100{,}000{,}000$
while $5n$ is only $50{,}000$. Constants depend on the machine and the language anyway; growth rate doesn't.

Formally, $f(n) = O(g(n))$ means there is a constant $c$ such that $f(n) \le c \cdot g(n)$ for all large enough
$n$. So Big-O is an **upper bound** on growth.

## The common classes

| Class         | Name         | Typical example                  |
| ------------- | ------------ | -------------------------------- |
| $O(1)$        | Constant     | Read `nums[i]`, append to a list |
| $O(\log n)$   | Logarithmic  | Binary search in a sorted list   |
| $O(n)$        | Linear       | Sum every element once           |
| $O(n \log n)$ | Linearithmic | `sorted()` / `list.sort()`       |
| $O(n^2)$      | Quadratic    | Compare every pair of elements   |
| $O(2^n)$      | Exponential  | Try every subset                 |

For $n = 1{,}000{,}000$, an $O(n \log n)$ algorithm does about $20$ million steps, which runs in about a second
even in Python. An $O(n^2)$ one does a trillion, which won't finish in an interview, or at all.

> [!tip] Rule of thumb for interviews
> Python does roughly $10^7$ simple steps per second (C++ about $10^8$). If $n$ can be $10^5$, $O(n^2)$ is
> $10^{10}$ steps: far too slow. Aim for $O(n \log n)$ or better.

## Counting loops

Most analysis comes down to counting how many times the innermost statement runs.

**One loop over the input** is $O(n)$:

```python
def total(nums: list[int]) -> int:
    result = 0
    for x in nums:  # runs n times
        result += x
    return result
```

**A loop inside a loop** over the same input is usually $O(n^2)$. Here the inner body runs
$\frac{n(n-1)}{2}$ times, which is still $O(n^2)$ after dropping constants:

```python
def has_duplicate(nums: list[int]) -> bool:
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False
```

**A loop that halves (or doubles) each time** is $O(\log n)$, because you can only halve $n$ about $\log_2 n$
times before reaching 1:

```python
def halvings(n: int) -> int:
    steps = 0
    while n > 1:
        n //= 2
        steps += 1
    return steps
```

**Loops one after another** add: $O(n) + O(n) = O(n)$. **Loops over different inputs** keep both variables: two
nested loops over lists of sizes $n$ and $m$ are $O(n \cdot m)$, not $O(n^2)$.

> [!warning] Hidden loops
> Built-in calls have costs too. `nums.pop(0)` shifts every remaining element, so it is $O(n)$, and so are
> `x in nums`, `nums.index(x)` and slicing. Calling one inside a loop over `nums` makes the whole thing $O(n^2)$.
> Always ask what each call costs.

## Best, worst and average case

The same algorithm can take different time on different inputs of the same size. Searching a list for a value
finishes after one step if it is first (best case) and after $n$ steps if it is missing (worst case). Unless an
interviewer says otherwise, give the **worst case**, and mention the average case when it differs in a way that
matters, as it does for hash tables.

> [!question]- Why don't we write the base of the logarithm?
> Because $\log_a n = \frac{\log_b n}{\log_b a}$, so changing the base only multiplies by a constant, and Big-O
> ignores constants. $O(\log_2 n)$ and $O(\log_{10} n)$ are the same class.

## Key takeaways

- Big-O describes how cost grows with input size, ignoring constants and lower-order terms.
- Know the ladder: $O(1) < O(\log n) < O(n) < O(n \log n) < O(n^2) < O(2^n)$.
- Count how often the innermost work runs: single loops are linear, nested loops multiply, halving gives $\log n$.
- Count the cost of built-in calls inside loops (`pop(0)`, `in` on a list, slicing).
- Quote the worst case unless asked otherwise.
