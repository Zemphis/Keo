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
