---
id: amortized-analysis
version: 1
---

# Amortized analysis

`list.append` is usually described as $O(1)$, yet every so often it copies the whole list. Both statements are true:
the copy is expensive, but rare enough that the **average cost per operation over any sequence** stays constant. That
kind of guarantee is called **amortized**.

## How a list grows

A Python list is a dynamic array: it keeps references to its items in one contiguous block with room to spare, its
**capacity**. While there is a free slot, `append` just writes into it, which is $O(1)$. When the block is full, the
list:

1. allocates a larger block (CPython grows it by about an eighth plus a little, so it is still a fixed _fraction_
   bigger each time),
2. copies every existing reference into it,
3. frees the old block, then adds the new item.

Step 2 costs $O(n)$. So a single `append` can be $O(n)$.

## Adding up the copies

The arithmetic is easiest with doubling. Suppose capacity starts at 1 and doubles each time it fills. Appending $n$
items triggers copies of size $1, 2, 4, \dots$ up to the largest power of two below $n$. That sum is

$$1 + 2 + 4 + \dots + 2^k < 2^{k+1} \le 2n.$$

So $n$ appends do at most $n$ writes plus fewer than $2n$ copies: under $3n$ steps in total, which is $O(n)$ for the
sequence and $O(1)$ **amortized** per append. Any fixed growth factor above 1 gives the same result with a different
constant (CPython's smaller factor copies more often, but each block is still a constant fraction bigger). This way of
analysing (total cost of a sequence divided by its length) is called the _aggregate method_.

> [!warning] Growing by a constant breaks it
> If the list grew by a fixed 10 slots instead of by a fraction, it would copy $10 + 20 + 30 + \dots$ items, about
> $n^2 / 20$ in total. Then $n$ appends cost $O(n^2)$: $O(n)$ per append. Geometric growth is what makes `append`
> cheap.

## Amortized is not average-case

These two ideas are easy to mix up:

- **Average case** is about random inputs: an unlucky input can still be slow every time.
- **Amortized** is a guarantee over **every** sequence of operations: no input makes $n$ appends cost more than
  $O(n)$ in total.

What amortized does _not_ promise is that each operation is fast. One append in a million may take a long time. For
most code that is fine. If you know the final size, you can create the list at that size once and fill it by index,
which avoids the regrowth entirely:

```python
values = [0] * n          # one allocation
for i in range(n):
    values[i] = i * i     # no reallocation during the loop
```

(Building with a list comprehension, `[i * i for i in range(n)]`, is just as good and usually faster.)

> [!note] Capacity is an implementation detail
> The language only promises that `append` is amortized $O(1)$; the exact growth pattern is up to the interpreter.
> Don't rely on it.

## The same argument inside loops

Amortized reasoning also explains loops that look quadratic but aren't. Here is a common shape:

```python
stack = []
for x in nums:
    while stack and stack[-1] < x:
        stack.pop()
    stack.append(x)
```

The `while` loop can pop many items in one iteration, so a quick glance says $O(n^2)$. But each item is appended
exactly once and therefore popped **at most once**. Over the whole run there are at most $n$ pops, so the total work
is $O(n)$. When a nested loop's inner work is "paid for" by items that can only be processed once, count the total
across the run instead of multiplying worst cases.

> [!question]- A queue built from two stacks moves all elements from the input stack to the output stack when the output stack is empty. What is the amortized cost per operation?
> $O(1)$. Each element is pushed onto the input stack once, moved once, and popped from the output stack once, so
> $n$ operations do $O(n)$ work in total.

## Key takeaways

- Amortized cost is total cost over a sequence divided by its length; it bounds every sequence, not random inputs.
- Growing capacity by a fixed fraction makes $n$ `append` calls cost $O(n)$ total, so $O(1)$ amortized; fixed-size
  growth would give $O(n^2)$.
- A single operation can still be slow; preallocate (`[0] * n`) or use a comprehension when you know the size.
- If each item is pushed and popped at most once, an inner `while` loop is $O(n)$ over the whole run.
