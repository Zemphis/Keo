---
id: asymptotic-bounds
version: 1
---

# Big-Omega, Big-Theta and growth rates

Big-O is the notation you will use most, but it is only one of three. Knowing all three helps you say exactly what
you mean, and ranking growth rates quickly is a skill you use every time you compare two approaches.

## Three kinds of bound

Each notation compares a running time $f(n)$ with a simpler function $g(n)$ once $n$ is large enough.

| Notation              | Read as     | Meaning                                                                                | Intuition                         |
| --------------------- | ----------- | -------------------------------------------------------------------------------------- | --------------------------------- |
| $f(n) = O(g(n))$      | "big-O"     | there are constants $c > 0$ and $n_0$ with $f(n) \le c \cdot g(n)$ for all $n \ge n_0$ | grows **no faster** than $g$      |
| $f(n) = \Omega(g(n))$ | "big-Omega" | there are $c > 0$ and $n_0$ with $f(n) \ge c \cdot g(n)$ for all $n \ge n_0$           | grows **at least as fast** as $g$ |
| $f(n) = \Theta(g(n))$ | "big-Theta" | both $O(g(n))$ and $\Omega(g(n))$                                                      | grows **at the same rate** as $g$ |

Take $f(n) = 3n^2 + 5n$. For $n \ge 5$, $5n \le n^2$, so $f(n) \le 4n^2$: that makes $f(n) = O(n^2)$. Also
$f(n) \ge 3n^2$ for every $n$, so $f(n) = \Omega(n^2)$. Both hold, so $f(n) = \Theta(n^2)$.

An upper bound does not have to be tight. $3n^2 + 5n$ is also $O(n^3)$ and $O(2^n)$: true, but useless. Likewise it
is $\Omega(n)$ and $\Omega(1)$.

> [!note] What interviewers mean by "O"
> In interviews, "this is $O(n \log n)$" almost always means the tight bound, $\Theta(n \log n)$. Answer with the
> tightest bound you can justify. Saying a linear scan is $O(n^2)$ is technically true and will still be marked
> wrong.

## Bounds are not the same as cases

Best, worst and average case describe **which inputs** you look at. $O$, $\Omega$ and $\Theta$ describe **how a
function grows**. You can combine them freely: linear search is $\Theta(n)$ in the worst case and $\Theta(1)$ in the
best case. A sort that must look at every element is $\Omega(n)$ in every case.

## Ranking growth rates

From slowest-growing to fastest:

$$1 < \log n < \sqrt{n} < n < n \log n < n^2 < n^3 < 2^n < n!$$

Some useful facts:

- **Log bases don't matter.** $\log_2 n = \log_{10} n / \log_{10} 2$, so different bases differ by a constant
  factor. That is why we write $O(\log n)$ without a base.
- **Any power of $n$ beats any power of $\log n$.** $n^{0.1}$ eventually outgrows $(\log n)^{10}$, even though that
  takes a very large $n$.
- **Exponentials beat polynomials.** $2^n$ eventually outgrows $n^{100}$.
- **Exponent bases do matter.** $3^n = (1.5)^n \cdot 2^n$, so $3^n$ is not $O(2^n)$.

## Polynomial versus exponential

The biggest gap on that list is between polynomials ($n^k$ for a fixed $k$) and exponentials ($2^n$, $n!$). Doubling
$n$ multiplies $n^2$ by 4 but squares $2^n$. With about $10^8$ simple steps per second, $n^2$ handles $n = 10^4$ in
a second, while $2^n$ is already stuck at $n \approx 27$. Polynomial time is the usual working definition of an
_efficient_ algorithm; an exponential algorithm is only usable when $n$ is small.

## Adding and multiplying

When an algorithm has more than one input, keep their sizes separate.

```cpp
// Two loops one after the other: O(a + b)
for (int x : A) process(x);
for (int y : B) process(y);

// A loop inside a loop over a different input: O(a * b)
for (int x : A)
    for (int y : B) compare(x, y);
```

Collapsing both sizes into one $n$ hides information. If `A` has 10 elements and `B` has a million, $O(a \cdot b)$
tells you the real cost, while "$O(n^2)$" suggests something much worse. Rule of thumb: steps one after another
**add**; work done for each step of an outer loop **multiplies**.

> [!example] Sorting then scanning
> Sort an array of $n$ strings, each up to $s$ characters long. Each comparison costs $O(s)$ and the sort makes
> $O(n \log n)$ comparisons, so the cost is $O(s \cdot n \log n)$, not $O(n \log n)$.

> [!question]- Is $n \log n$ in $O(n^{1.5})$?
> Yes. Divide both by $n$: the question becomes whether $\log n$ is $O(\sqrt{n})$, and any power of $n$ eventually
> outgrows a logarithm.

## Key takeaways

- $O$ is an upper bound, $\Omega$ a lower bound, $\Theta$ a tight bound; state the tightest one you can justify.
- Cases (best/worst/average) choose the inputs; bounds describe growth. They combine.
- $1 < \log n < \sqrt{n} < n < n \log n < n^2 < 2^n < n!$; log bases don't matter, exponent bases do.
- Polynomial time is "efficient"; exponential time only works for small $n$.
- Keep separate input sizes separate: sequential work adds, nested work multiplies.
