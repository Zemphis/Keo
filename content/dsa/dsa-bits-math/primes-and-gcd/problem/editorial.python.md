## Intuition

Factorising each of up to a million numbers by trial division would cost about $n \sqrt{n} = 10^9$ steps. A sieve
computes the **smallest prime factor** of every number up to `n` in one pass, and with it a two-prime test is a single
check: `x` is a product of exactly two primes when `x / spf[x]` is itself prime.

## Algorithm

1. Sieve: for each `i` from 2 with `spf[i] == 0` (so `i` is prime), set `spf[m] = i` for every multiple `m` not yet marked.
2. For each `x` from 4 to `n`: let `rest = x / spf[x]`. Count `x` if `rest` is prime, that is `spf[rest] == rest`.

## Why it's correct

Write `x = p · rest` with `p = spf[x]`, its smallest prime factor. `x` has exactly two prime factors (with multiplicity)
exactly when `rest` has exactly one, meaning `rest` is prime. A number `r > 1` is prime precisely when its smallest prime
factor is itself.

## Complexity

- Time: $O(n \log \log n)$ for the sieve, plus $O(n)$ for the count.
- Space: $O(n)$ for `spf`.

## Common mistakes

Counting only products of two **distinct** primes (squares of primes such as 4 and 9 count too). Counting numbers with two
**distinct** prime factors (12 = 2 · 2 · 3 has three prime factors with multiplicity, so it doesn't count). Trial
division per number, which is too slow at $n = 10^6$.

```python
def count_two_prime(n: int) -> int:
    if n < 4:
        return 0
    # spf[x] = smallest prime factor of x (sieve).
    spf = [0] * (n + 1)
    for i in range(2, n + 1):
        if spf[i] == 0:  # i is prime
            for m in range(i, n + 1, i):
                if spf[m] == 0:
                    spf[m] = i
    count = 0
    for x in range(4, n + 1):
        rest = x // spf[x]  # x = smallest prime * rest
        if rest > 1 and spf[rest] == rest:  # rest is prime: exactly two prime factors
            count += 1
    return count
```
