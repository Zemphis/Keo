---
id: amortized-analysis
version: 1
---

# Amortized analysis

`std::vector::push_back` is usually described as $O(1)$, yet every so often it copies the whole vector. Both
statements are true: the copy is expensive, but rare enough that the **average cost per operation over any sequence**
stays constant. That kind of guarantee is called **amortized**.

## How a vector grows

A vector keeps its elements in one contiguous block with room to spare: its **capacity**. While `size() <
capacity()`, `push_back` just writes into the next slot, which is $O(1)$. When the block is full, the vector:

1. allocates a larger block (typically 1.5 or 2 times the old capacity, depending on the library),
2. copies (or moves) every existing element into it,
3. frees the old block, then adds the new element.

Step 2 costs $O(n)$. So a single `push_back` can be $O(n)$.

## Adding up the copies

Suppose capacity starts at 1 and doubles each time it fills. Pushing $n$ elements triggers copies of size
$1, 2, 4, \dots$ up to the largest power of two below $n$. That sum is

$$1 + 2 + 4 + \dots + 2^k < 2^{k+1} \le 2n.$$

So $n$ pushes do at most $n$ writes plus fewer than $2n$ copies: under $3n$ steps in total, which is $O(n)$ for the
sequence and $O(1)$ **amortized** per push. This way of analysing (total cost of a sequence divided by its length)
is called the _aggregate method_.

> [!warning] Growing by a constant breaks it
> If the vector grew by a fixed 10 slots instead of doubling, it would copy $10 + 20 + 30 + \dots$ elements, about
> $n^2 / 20$ in total. Then $n$ pushes cost $O(n^2)$: $O(n)$ per push. Geometric growth is what makes `push_back`
> cheap.

## Amortized is not average-case

These two ideas are easy to mix up:

- **Average case** is about random inputs: an unlucky input can still be slow every time.
- **Amortized** is a guarantee over **every** sequence of operations: no input makes $n$ pushes cost more than
  $O(n)$ in total.

What amortized does _not_ promise is that each operation is fast. One push in a million may take a long time. For
most code that is fine; for latency-sensitive code (a game frame, a trading system) a sudden $O(n)$ pause can
matter. If you know the final size, `reserve(n)` allocates once up front and removes the reallocations entirely.

```cpp
std::vector<int> v;
v.reserve(n);                       // one allocation
for (int i = 0; i < n; i++) v.push_back(i);  // no reallocation during the loop
```

> [!note] Capacity values vary
> The C++ standard only requires amortized constant time; the growth factor is up to the library. Don't rely on
> exact `capacity()` values.

## The same argument inside loops

Amortized reasoning also explains loops that look quadratic but aren't. Here is a common shape:

```cpp
std::vector<int> st;
for (int x : nums) {
    while (!st.empty() && st.back() < x) st.pop_back();
    st.push_back(x);
}
```

The `while` loop can pop many elements in one iteration, so a quick glance says $O(n^2)$. But each element is
pushed exactly once and therefore popped **at most once**. Over the whole run there are at most $n$ pops, so the
total work is $O(n)$. When a nested loop's inner work is "paid for" by elements that can only be processed once,
count the total across the run instead of multiplying worst cases.

> [!question]- A queue built from two stacks moves all elements from the input stack to the output stack when the output stack is empty. What is the amortized cost per operation?
> $O(1)$. Each element is pushed onto the input stack once, moved once, and popped from the output stack once, so
> $n$ operations do $O(n)$ work in total.

## Key takeaways

- Amortized cost is total cost over a sequence divided by its length; it bounds every sequence, not random inputs.
- Doubling capacity makes $n$ `push_back` calls cost $O(n)$ total, so $O(1)$ amortized; fixed-size growth gives $O(n^2)$.
- A single operation can still be slow; use `reserve` when you know the size or need steady latency.
- If each element is pushed and popped at most once, an inner `while` loop is $O(n)$ over the whole run.
