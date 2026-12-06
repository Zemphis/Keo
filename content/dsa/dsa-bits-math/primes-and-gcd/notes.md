---
id: primes-and-gcd
version: 1
---

# Primes, GCD and modular arithmetic

A small toolkit of number theory shows up in interviews more than you might expect: testing primes, generating all
primes up to a limit, factorising, greatest common divisors, and doing arithmetic "modulo $10^9 + 7$" so huge counts fit
in a `long long`. Each tool is short; the bugs are in the edge cases and in overflow.

## Testing a prime

A number $n \ge 2$ is prime if no number from 2 to $\sqrt{n}$ divides it. If $n = a \cdot b$ with $a \le b$, then
$a \le \sqrt{n}$, so checking up to the square root is enough.

```cpp
bool isPrime(long long n) {
    if (n < 2) return false;
    for (long long d = 2; d * d <= n; d++)      // d * d avoids floating-point sqrt
        if (n % d == 0) return false;
    return true;
}
```

$O(\sqrt{n})$ per number.

## The Sieve of Eratosthenes

To find **all** primes up to $n$, cross out multiples instead of testing each number:

```cpp
std::vector<bool> sieve(int n) {
    std::vector<bool> prime(n + 1, true);
    prime[0] = false;
    if (n >= 1) prime[1] = false;
    for (long long p = 2; p * p <= n; p++)
        if (prime[p])
            for (long long m = p * p; m <= n; m += p) prime[m] = false;   // start at p*p
    return prime;
}
```

Starting at `p * p` is safe because smaller multiples were already crossed out by smaller primes. Cost:
$O(n \log \log n)$, essentially linear; $n = 10^7$ is fine.

A variant stores the **smallest prime factor** `spf[x]` of every number. Then any $x \le n$ factorises in $O(\log x)$ by
repeatedly dividing by `spf[x]`, which is handy when you need factors of many numbers.

## Prime factorisation by trial division

```cpp
std::vector<long long> factor(long long n) {
    std::vector<long long> f;
    for (long long d = 2; d * d <= n; d++)
        while (n % d == 0) { f.push_back(d); n /= d; }
    if (n > 1) f.push_back(n);                    // what remains is a prime
    return f;
}
```

## GCD and LCM

The **greatest common divisor** follows from one fact: $\gcd(a, b) = \gcd(b, a \bmod b)$, since any common divisor of $a$
and $b$ also divides $a \bmod b$. This is **Euclid's algorithm**:

```cpp
long long gcd(long long a, long long b) { return b == 0 ? a : gcd(b, a % b); }
```

It runs in $O(\log \min(a, b))$ steps, because the numbers shrink at least by half every two steps. C++17 also has
`std::gcd` and `std::lcm` in `<numeric>`.

The **least common multiple** is $\text{lcm}(a, b) = a / \gcd(a, b) \cdot b$. Divide **first**: computing `a * b` first
can overflow even when the LCM fits.

## Modular arithmetic

When answers are astronomically large (counting paths, arrangements), problems ask for them modulo $M = 10^9 + 7$, a
prime. The rules:

- $(a + b) \bmod M = ((a \bmod M) + (b \bmod M)) \bmod M$, and the same for multiplication.
- Multiply in `long long`: two values below $M$ multiply to about $10^{18}$, which fits in 64 bits but not 32.
- Subtraction can go negative in C++: use `((a - b) % M + M) % M`.
- **Never divide** directly: `(a / b) % M` is wrong. Multiply by the modular inverse instead, which for a prime $M$ is
  $b^{M-2} \bmod M$ (Fermat's little theorem).

Powers are computed by **fast exponentiation** (squaring), $O(\log e)$:

```cpp
long long power(long long base, long long e, long long mod) {
    long long result = 1;
    base %= mod;
    while (e > 0) {
        if (e & 1) result = result * base % mod;   // this bit of e is set
        base = base * base % mod;                  // square for the next bit
        e >>= 1;
    }
    return result;
}
```

> [!question]- What is gcd(84, 36), step by step?
> gcd(84, 36) → gcd(36, 12) → gcd(12, 0) = 12.

## Key takeaways

- Test primality up to $\sqrt{n}$ (use `d * d <= n`); $O(\sqrt{n})$.
- The sieve finds all primes up to $n$ in $O(n \log \log n)$; storing smallest prime factors allows fast factorisation.
- Euclid: `gcd(a, b) = gcd(b, a % b)`, $O(\log)$ steps; `lcm = a / gcd * b`, dividing first.
- Modulo $10^9 + 7$: reduce after every operation, multiply in `long long`, fix negatives, never divide directly.
- Fast exponentiation computes $b^e \bmod M$ in $O(\log e)$.
