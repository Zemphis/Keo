---
id: randomized-algorithms
version: 1
---

# Randomized algorithms

A randomized algorithm flips coins as it runs. That sounds unreliable, but randomness is a powerful tool: it can make
the worst case vanishingly unlikely (random pivots in quicksort), make an algorithm simple where a deterministic one is
complicated (quickselect), and defeat adversaries who try to craft bad inputs (random hash seeds). A few randomized
techniques also come up directly as interview questions.

## Two kinds

- **Las Vegas**: always correct; the **running time** is random. Randomized quicksort and quickselect always sort or
  select correctly; only their speed depends on luck, and it is fast in expectation.
- **Monte Carlo**: fixed running time; the **answer** may be wrong with small probability. Example: a probabilistic
  primality test, which can be repeated to drive the error probability as low as you like.

## Analysing with expectation

The tool is **expected value**, and the trick is usually linearity of expectation. Randomized quicksort, for instance,
compares two elements only if one of them is the first pivot chosen from the range between them; summing those
probabilities over all pairs gives an expected $O(n \log n)$ comparisons, for **every** input. The randomness lives in the
algorithm, so no input is consistently bad.

## Shuffling: Fisher-Yates

To shuffle an array uniformly (every permutation equally likely), go from the end, swapping each position with a random
position **at or before** it:

```cpp
std::mt19937 rng(12345);                       // fixed seed: reproducible
for (int i = (int)a.size() - 1; i > 0; i--) {
    std::uniform_int_distribution<int> pick(0, i);
    std::swap(a[i], a[pick(rng)]);
}
```

Each of the $n!$ sequences of choices produces a distinct permutation, so all are equally likely. A tempting wrong
version swaps every position with **any** index `0..n-1`. That makes $n^n$ equally likely sequences, and since $n^n$ isn't
divisible by $n!$ in general (for $n = 3$: 27 sequences over 6 permutations), some permutations must come up more often.
In C++, `std::shuffle(a.begin(), a.end(), rng)` does it correctly.

## Reservoir sampling

How do you pick one item uniformly at random from a stream whose length you don't know in advance, using $O(1)$ memory?
Keep the first item; when the $i$-th item arrives (1-based), replace the kept item with probability $1/i$.

Why it's uniform: item $i$ is chosen at step $i$ with probability $1/i$, then survives each later step $j$ with probability
$(j-1)/j$. The product telescopes:
$\frac{1}{i} \cdot \frac{i}{i+1} \cdot \frac{i+1}{i+2} \cdots \frac{n-1}{n} = \frac{1}{n}$.

To keep $k$ items, keep the first $k$; then the $i$-th item replaces a random kept one with probability $k/i$.

## Random hashing

A fixed hash function has inputs that all collide; if an attacker knows it, they can slow a hash table to $O(n)$ per
operation. Choosing the hash function **randomly** at startup (for example a random multiplier or seed) makes any fixed
input collide rarely in expectation. The same idea powers rolling hashes for string matching with a random base.

## Practical notes for C++

- Use `std::mt19937` (or `mt19937_64`) with `uniform_int_distribution`, not `rand() % n`, which has a small range and a
  bias.
- Use a **fixed seed** when results must be reproducible (tests, debugging); seed from a clock or `std::random_device`
  when they must be unpredictable.

> [!question]- In reservoir sampling, with what probability does the 5th item replace the kept item?
> $1/5$, and then the 5th item ends up chosen with overall probability $1/n$ once the stream of $n$ items ends.

## Key takeaways

- Las Vegas: always right, random time (randomized quicksort). Monte Carlo: fixed time, small chance of a wrong answer.
- Randomness in the algorithm means no input is reliably bad; analyse with expectation and linearity.
- Fisher-Yates: swap position `i` with a random index in `[0, i]`; swapping with any index is biased.
- Reservoir sampling keeps the $i$-th item with probability $1/i$: uniform with $O(1)$ memory.
- Use `mt19937` and distributions; fix the seed for reproducibility.
