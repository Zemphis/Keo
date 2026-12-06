long long countOddPairs(const vector<int>& codes) {
    long long odd = 0, even = 0;
    for (int c : codes) {
        if (__builtin_popcount((unsigned)c) % 2) odd++;
        else even++;
    }
    // popcount(a ^ b) is odd exactly when a and b have popcounts of different parity.
    return odd * even;
}
