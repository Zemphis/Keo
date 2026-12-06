int distinctFragments(const string& signal, int k) {
    int n = signal.size();
    if (k > n) return 0;
    // Two independent polynomial hashes; a collision would need both to collide at once.
    const long long M1 = 1000000007, M2 = 998244353, B1 = 131, B2 = 137;
    long long p1 = 1, p2 = 1;  // B^(k-1) for each modulus
    for (int i = 0; i < k - 1; i++) {
        p1 = p1 * B1 % M1;
        p2 = p2 * B2 % M2;
    }
    long long h1 = 0, h2 = 0;
    for (int i = 0; i < k; i++) {
        h1 = (h1 * B1 + signal[i]) % M1;
        h2 = (h2 * B2 + signal[i]) % M2;
    }
    unordered_set<long long> seen;
    seen.reserve(2 * (n - k + 1));
    for (int i = 0;; i++) {
        seen.insert(h1 * M2 + h2);  // pack both hashes into one key (fits in 63 bits)
        if (i + k == n) break;
        h1 = ((h1 - signal[i] * p1 % M1 + M1) % M1 * B1 + signal[i + k]) % M1;
        h2 = ((h2 - signal[i] * p2 % M2 + M2) % M2 * B2 + signal[i + k]) % M2;
    }
    return seen.size();
}
