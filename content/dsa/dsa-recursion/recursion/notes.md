---
id: recursion
version: 1
---

# Recursion

A recursive function solves a problem by calling itself on a smaller version of the same problem. It is the natural
way to handle anything defined in terms of itself: trees, nested structures, "all combinations of…", divide and
conquer. Interviewers use it constantly, so you need to write recursive code confidently and analyse its cost.

## Base case and recursive case

Every recursive function needs:

1. a **base case**: an input small enough to answer directly, with no further calls;
2. a **recursive case**: reduce the problem, call yourself, and build the answer from the result.

```cpp
long long factorial(int n) {
    if (n <= 1) return 1;            // base case
    return n * factorial(n - 1);     // recursive case: a smaller n
}
```

The recursive case must make **progress** toward the base case, or the function never stops. A missing or unreachable
base case leads to a stack overflow.

> [!tip] Trust the recursion
> When writing the recursive case, assume the call on the smaller input already returns the right answer, and only
> ask: "how do I build my answer from it?" This "leap of faith" is the same reasoning as a proof by induction.

## The call stack

Each call gets its own **stack frame** holding its parameters and local variables. `factorial(4)` pushes frames for
4, 3, 2 and 1; the deepest returns first, and each frame finishes its multiplication as the stack unwinds.

Two consequences:

- **Space**: recursion depth $d$ costs $O(d)$ stack memory, even if nothing is allocated.
- **Limits**: the default stack is a few megabytes, so depth in the hundreds of thousands can crash. A recursion over a
  linked list or a degenerate tree with $10^6$ nodes is risky in C++.

## Recursion trees and running time

Draw each call as a node with its recursive calls as children. Total time is the work summed over all nodes.

```cpp
int fib(int n) {
    if (n < 2) return n;
    return fib(n - 1) + fib(n - 2);
}
```

Each call makes two more, so the tree has about $2^n$ nodes (more precisely about $1.6^n$): exponential time. The tree's
**depth** is only $n$, so the space is $O(n)$. Many of those nodes repeat the same work (`fib(3)` is computed again and
again), which is the cue for memoization in dynamic programming.

Common shapes:

| Calls per level | Input shrinks by       | Typical cost  | Example                      |
| --------------- | ---------------------- | ------------- | ---------------------------- |
| one call        | 1                      | $O(n)$        | factorial, list traversal    |
| one call        | half                   | $O(\log n)$   | binary search, fast power    |
| two calls       | half, plus $O(n)$ work | $O(n \log n)$ | merge sort                   |
| two calls       | 1                      | $O(2^n)$      | naive Fibonacci, all subsets |

## Tail calls

A call is a **tail call** when it is the very last thing the function does (`return f(n - 1, acc * n);`). Some
languages guarantee that tail calls reuse the current frame, making them as cheap as a loop. C++ does **not**
guarantee it: optimising compilers often do it, but you can't rely on it, so deep tail recursion can still overflow.

## Turning recursion into iteration

Any recursion can be rewritten with a loop and, if needed, an explicit stack:

- **Single recursive call** (linear recursion): usually becomes a plain loop with an accumulator.
- **Several calls** (trees, DFS): push pending work onto a `std::vector` used as a stack.

```cpp
long long factorialIter(int n) {
    long long result = 1;
    for (int i = 2; i <= n; i++) result *= i;
    return result;
}
```

Prefer recursion when it makes the code clearer and the depth is small (balanced trees, divide and conquer); prefer
iteration when depth could be huge.

> [!question]- What is the time and space of a function that calls itself once on n / 2 and does O(1) work?
> $O(\log n)$ time and $O(\log n)$ space: the chain of calls is $\log_2 n$ long.

## Key takeaways

- Recursion = base case + recursive case that makes progress toward it.
- Each active call uses a stack frame: depth $d$ means $O(d)$ space and a risk of stack overflow when $d$ is huge.
- Analyse time with a recursion tree: total work over all calls. Two calls on $n - 1$ is exponential.
- C++ does not guarantee tail-call optimisation.
- Linear recursion becomes a loop; branching recursion becomes a loop with an explicit stack.
