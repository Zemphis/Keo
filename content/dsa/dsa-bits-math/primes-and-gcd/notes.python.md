---
id: primes-and-gcd
version: 1
---

# Primes, GCD and modular arithmetic

A small toolkit of number theory shows up in interviews more than you might expect: testing primes, generating all
primes up to a limit, factorising, greatest common divisors, and doing arithmetic "modulo $10^9 + 7$" so huge counts stay
small. Each tool is short; the bugs are in the edge cases.

## Testing a prime

A number $n \ge 2$ is prime if no number from 2 to $\sqrt{n}$ divides it. If $n = a \cdot b$ with $a \le b$, then
$a \le \sqrt{n}$, so checking up to the square root is enough.

```python
def is_prime(n: int) -> bool:
    if n < 2:
        return False
    d = 2
    while d * d <= n:          # d * d avoids floating-point sqrt (math.isqrt(n) works too)
        if n % d == 0:
            return False
        d += 1
    return True
```

$O(\sqrt{n})$ per number.

## The Sieve of Eratosthenes

To find **all** primes up to $n$, cross out multiples instead of testing each number:

```python
def sieve(n: int) -> list[bool]:
    prime = [True] * (n + 1)
    prime[0] = False
    if n >= 1:
        prime[1] = False
    p = 2
    while p * p <= n:
        if prime[p]:
            prime[p * p :: p] = [False] * len(range(p * p, n + 1, p))   # start at p*p
        p += 1
    return prime
```

Starting at `p * p` is safe because smaller multiples were already crossed out by smaller primes. Cost:
$O(n \log \log n)$, essentially linear; $n = 10^7$ is fine.

A variant stores the **smallest prime factor** `spf[x]` of every number. Then any $x \le n$ factorises in $O(\log x)$ by
repeatedly dividing by `spf[x]`, which is handy when you need factors of many numbers.

## Prime factorisation by trial division

```python
def factor(n: int) -> list[int]:
    f = []
    d = 2
    while d * d <= n:
        while n % d == 0:
            f.append(d)
            n //= d
        d += 1
    if n > 1:
        f.append(n)            # what remains is a prime
    return f
```

## GCD and LCM

The **greatest common divisor** follows from one fact: $\gcd(a, b) = \gcd(b, a \bmod b)$, since any common divisor of $a$
and $b$ also divides $a \bmod b$. This is **Euclid's algorithm**:

```python
def gcd(a: int, b: int) -> int:
    return a if b == 0 else gcd(b, a % b)
```

It runs in $O(\log \min(a, b))$ steps, because the numbers shrink at least by half every two steps. Python has them
built in: `math.gcd(a, b)` and `math.lcm(a, b)`.

The **least common multiple** is $\text{lcm}(a, b) = a / \gcd(a, b) \cdot b$. Python ints never overflow, but dividing
first keeps the numbers small (and is the habit that matters in C++ or Java, where `a * b` can overflow).

## Modular arithmetic

When answers are astronomically large (counting paths, arrangements), problems ask for them modulo $M = 10^9 + 7$, a
prime. The rules:

- $(a + b) \bmod M = ((a \bmod M) + (b \bmod M)) \bmod M$, and the same for multiplication.
- Python ints don't overflow, so `a * b % M` is safe; reducing after every step keeps the numbers small and fast.
- Subtraction is easy in Python: `(a - b) % M` is never negative, because `%` takes the sign of the divisor. (In C++
  you need `((a - b) % M + M) % M`.)
- **Never divide** directly: `(a / b) % M` is wrong. Multiply by the modular inverse instead, which for a prime $M$ is
  $b^{M-2} \bmod M$ (Fermat's little theorem): `pow(b, M - 2, M)`, or simply `pow(b, -1, M)` in Python 3.8+.

Powers are computed by **fast exponentiation** (squaring), $O(\log e)$:

```python
def power(base: int, e: int, mod: int) -> int:
    result = 1
    base %= mod
    while e > 0:
        if e & 1:
            result = result * base % mod   # this bit of e is set
        base = base * base % mod           # square for the next bit
        e >>= 1
    return result
# Python's built-in does exactly this: pow(base, e, mod)
```

> [!question]- What is gcd(84, 36), step by step?
> gcd(84, 36) → gcd(36, 12) → gcd(12, 0) = 12.

## Key takeaways

- Test primality up to $\sqrt{n}$ (use `d * d <= n`); $O(\sqrt{n})$.
- The sieve finds all primes up to $n$ in $O(n \log \log n)$; storing smallest prime factors allows fast factorisation.
- Euclid: `gcd(a, b) = gcd(b, a % b)`, $O(\log)$ steps; `lcm = a / gcd * b`, dividing first.
- Modulo $10^9 + 7$: reduce after every operation and never divide directly; Python's `%` is never negative.
- Fast exponentiation computes $b^e \bmod M$ in $O(\log e)$; Python's `pow(b, e, M)` does it for you.
