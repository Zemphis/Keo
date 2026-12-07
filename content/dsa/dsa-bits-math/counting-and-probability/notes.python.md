---
id: counting-and-probability
version: 1
---

# Counting and probability

Interviewers use counting and probability in two ways: directly ("how many ways…", "what is the chance…") and
indirectly, to analyse algorithms (how many subsets does this search visit? how many comparisons on average?). The
tools fit on one page; the skill is choosing the right one and checking small cases.

## Counting rules

- **Product rule**: if a choice has $a$ options and an independent second choice has $b$, together there are $a \cdot b$
  outcomes. A 4-digit PIN has $10^4$ possibilities.
- **Sum rule**: if outcomes fall into separate (non-overlapping) cases, add the counts of each case.
- **Subsets**: each of $n$ items is in or out, so there are $2^n$ subsets.
- **Permutations** (order matters, no repeats): arranging all $n$ items gives $n!$; choosing and arranging $k$ of them
  gives $n! / (n-k)!$.
- **Combinations** (order doesn't matter): choosing $k$ of $n$ gives
  $\binom{n}{k} = \frac{n!}{k!\,(n-k)!}$.

Computing $\binom{n}{k}$ step by step keeps every intermediate value an integer and small (Python wouldn't overflow,
but huge factorials are slow; in C++ they overflow). The standard library also has `math.comb(n, k)` and
`math.perm(n, k)`:

```python
def choose(n: int, k: int) -> int:
    if k < 0 or k > n:
        return 0
    k = min(k, n - k)
    r = 1
    for i in range(1, k + 1):
        r = r * (n - k + i) // i     # r is C(n-k+i, i) after each step
    return r
# Python also has it built in: math.comb(n, k)
```

For huge values modulo a prime, precompute factorials and inverse factorials instead.

## The pigeonhole principle

If more than $n$ items go into $n$ boxes, some box holds at least two. It answers "must there be…?" questions: among 13
people, two share a birth month; among any $n + 1$ integers, two have the same remainder mod $n$. In algorithms it
guarantees collisions (a hash table with more keys than buckets) and repeated states (a sequence of values from a finite
set must eventually cycle).

## Probability basics

For equally likely outcomes, probability = favourable outcomes / total outcomes.

- **Independent events** (one doesn't affect the other): $P(A \text{ and } B) = P(A) \cdot P(B)$.
- **Mutually exclusive events** (can't both happen): $P(A \text{ or } B) = P(A) + P(B)$. In general,
  $P(A \text{ or } B) = P(A) + P(B) - P(A \text{ and } B)$.
- **Complement**: "at least one" is usually easiest as $1 - P(\text{none})$. The chance of at least one six in four dice
  rolls is $1 - (5/6)^4 \approx 0.52$.

## Expected value and linearity

The **expected value** of a random quantity is its probability-weighted average: a fair die averages
$(1 + 2 + \dots + 6)/6 = 3.5$.

**Linearity of expectation** says $E[X + Y] = E[X] + E[Y]$, **even when $X$ and $Y$ are dependent**. That makes hard
problems easy: break the quantity into simple indicator pieces (1 if something happens, 0 otherwise) and add their
probabilities.

> [!example] Fixed points of a shuffle
> Shuffle $n$ cards uniformly. How many end in their original position, on average? Card $i$ stays put with probability
> $1/n$. Summing over $n$ cards gives an expected value of exactly 1, for every $n$, despite the cards being dependent.

## Puzzle technique

For brain teasers: work out tiny cases by hand ($n = 1, 2, 3$), look for a pattern, then explain why it holds. State
assumptions out loud (fair coin? independent?). Interviewers care more about the reasoning than the final number.

> [!question]- How many ways can you choose a 3-person team from 10 people?
> $\binom{10}{3} = 120$: $10 \cdot 9 \cdot 8 / 3! = 720 / 6$.

## Key takeaways

- Product rule multiplies independent choices; sum rule adds separate cases.
- $2^n$ subsets, $n!$ orderings, $\binom{n}{k}$ unordered choices; compute $\binom{n}{k}$ step by step (or `math.comb`).
- Pigeonhole: more items than boxes forces a shared box.
- Independent events multiply; exclusive events add; "at least one" = 1 − P(none).
- Linearity of expectation holds even for dependent variables: sum the probabilities of simple indicator events.
