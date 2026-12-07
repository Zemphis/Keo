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

Forgetting the modulus until the end (the counts grow into huge, slow numbers). Skipping broken stairs in the loop over `s`
instead of zeroing them (they must still be jumpable). Starting with `ways[0] = 0`, which makes every count 0.

```python
def count_climbs(n: int, steps: list[int], broken: list[int]) -> int:
    MOD = 1_000_000_007
    rotten = set(broken)
    ways = [0] * (n + 1)  # ways[i] = sequences of moves ending on stair i
    ways[0] = 1
    for i in range(1, n + 1):
        if i in rotten:  # can't stand here: stays 0
            continue
        ways[i] = sum(ways[i - s] for s in steps if i - s >= 0) % MOD
    return ways[n]
```
