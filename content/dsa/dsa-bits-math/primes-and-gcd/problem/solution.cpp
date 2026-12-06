int countTwoPrime(int n) {
    if (n < 4) return 0;
    // spf[x] = smallest prime factor of x (sieve).
    vector<int> spf(n + 1, 0);
    for (int i = 2; i <= n; i++)
        if (spf[i] == 0)  // i is prime
            for (long long m = i; m <= n; m += i)
                if (spf[m] == 0) spf[m] = i;

    int count = 0;
    for (int x = 4; x <= n; x++) {
        int rest = x / spf[x];  // x = smallest prime * rest
        if (rest > 1 && spf[rest] == rest) count++;  // rest is prime: exactly two prime factors
    }
    return count;
}
