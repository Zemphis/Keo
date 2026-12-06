## Intuition

Storing every length-`k` substring in a set of strings costs $O(n \cdot k)$ time and memory, up to $10^{10}$ when `k` is
large. A rolling hash represents each window by a number, updated in $O(1)$ per slide, so the whole scan is $O(n)$ and the
set holds numbers instead of strings.

## Algorithm

1. If `k > n`, return 0.
2. Compute the polynomial hash of the first window, using two different moduli (and bases) at once.
3. Slide the window: remove the outgoing character's contribution (`char · B^(k-1)`), multiply by `B`, add the incoming
   character, for each hash.
4. Insert the pair of hashes, packed into one `long long` as `h1 * M2 + h2`, into an `unordered_set`. The answer is its
   size.

## Why it's correct

Equal substrings always produce equal hash pairs, so every distinct substring contributes exactly one key, provided no two
**different** substrings produce the same pair. With two independent moduli near $10^9$, the chance of such a collision
among $10^5$ windows is tiny (on the order of $10^{-8}$), which is why double hashing is standard for this kind of
counting. Packing is collision-free: `h1 < M1` and `h2 < M2`, so `h1 * M2 + h2` is unique per pair and below $2^{63}$.

## Complexity

- Time: $O(n)$ expected.
- Space: $O(n)$ for the set.

## Common mistakes

A single 32-bit-range hash with many windows can collide and undercount. Forgetting `+ M` after the subtraction gives
negative hashes. Comparing actual strings for every window brings back the $O(nk)$ cost.

```cpp
int distinctFragments(const string& signal, int k) {
    int n = signal.size();
    if (k > n) return 0;
    const long long M1 = 1000000007, M2 = 998244353, B1 = 131, B2 = 137;
    long long p1 = 1, p2 = 1;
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
    for (int i = 0;; i++) {
        seen.insert(h1 * M2 + h2);
        if (i + k == n) break;
        h1 = ((h1 - signal[i] * p1 % M1 + M1) % M1 * B1 + signal[i + k]) % M1;
        h2 = ((h2 - signal[i] * p2 % M2 + M2) % M2 * B2 + signal[i + k]) % M2;
    }
    return seen.size();
}
```
