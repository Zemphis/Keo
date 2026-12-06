## Intuition

Every route to stair `i` ends with one move of some allowed size `s`, made from stair `i - s`. So the number of routes to
`i` is the sum of the routes to each possible previous stair. Broken stairs simply have zero routes, so they never feed
later stairs.

## The DP

- **State**: `ways[i]` = number of move sequences that end standing on stair `i`.
- **Transition**: `ways[i] = sum over s in steps with i - s >= 0 of ways[i - s]`, or 0 if `i` is broken.
- **Base case**: `ways[0] = 1` (the empty sequence).
- **Answer**: `ways[n]`, filling `i` upward.

## Why it's correct

Sequences ending on stair `i` are split by their last move: distinct last moves give distinct sequences, and removing the
last move of size `s` leaves exactly a sequence ending on stair `i - s`. Setting broken stairs to 0 excludes every
sequence that stands on one, while sequences that jump over them are still counted from earlier stairs.

## Complexity

- Time: $O(n \cdot k)$ for $k$ step sizes, here at most $10^6$.
- Space: $O(n)$.

## Common mistakes

Forgetting the modulus until the end (the counts overflow long before). Skipping broken stairs in the loop over `s`
instead of zeroing them (they must still be jumpable). Starting with `ways[0] = 0`, which makes every count 0.

```cpp
int countClimbs(int n, const vector<int>& steps, const vector<int>& broken) {
    const long long MOD = 1000000007;
    vector<bool> rotten(n + 1, false);
    for (int b : broken) rotten[b] = true;
    vector<long long> ways(n + 1, 0);
    ways[0] = 1;
    for (int i = 1; i <= n; i++) {
        if (rotten[i]) continue;
        for (int s : steps)
            if (i - s >= 0) ways[i] = (ways[i] + ways[i - s]) % MOD;
    }
    return (int)ways[n];
}
```
