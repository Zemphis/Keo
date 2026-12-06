## Intuition

Checking every stretch is $O(n^2)$ stretches, too many for $10^5$ slots. The number of echoes is **monotone**: adding
a slot to a stretch can only turn a track into an echo (its count reaches 2), never undo one, and removing a slot can
only lose echoes. So "at most `x` echoes" is a classic counting window. "Exactly `k`" is not (shrinking a stretch with
`k` echoes can drop it to `k - 1`), but it is the difference of two "at most" counts:

$$\text{exactly}(k) = \text{atMost}(k) - \text{atMost}(k - 1).$$

## Algorithm

`atMost(x)`, with `atMost(-1) = 0`:

1. Keep `cnt` (plays per track in the window) and `rep` (tracks with `cnt >= 2`).
2. For each `r`, add `tracks[r]`; if its count became 2, `rep++`.
3. While `rep > x`, remove `tracks[l]`; if its count dropped to 1, `rep--`; move `l` right.
4. Add `r - l + 1`: every start from `l` to `r` has at most `x` echoes.

The answer is `atMost(k) - atMost(k - 1)`.

## Why it's correct

`rep` changes only when a count crosses between 1 and 2, so it always equals the number of echoes in the window. For
each `r`, the loop leaves `l` at the smallest start whose stretch has at most `x` echoes; by monotonicity every later
start also qualifies and every earlier one doesn't, so `r - l + 1` is exactly the number of qualifying stretches
ending at `r`. Stretches with at most `k` echoes are those with exactly `k` plus those with at most `k - 1`, so the
difference counts exactly `k`.

## Complexity

- Time: $O(n)$ on average: two passes, each adding and removing every slot once.
- Space: $O(n)$ for the count map.

## Common mistake

Trying to slide a single window that keeps "exactly `k`": it either skips valid stretches or counts invalid ones,
because valid starts form a middle range. Other traps: forgetting that a third play of a track is still one echo
(only the 1 → 2 transition matters), and using `int` for the total, which can reach about $5 \times 10^9$.

```cpp
long long atMostEchoes(const vector<int>& tracks, int limit) {
    if (limit < 0) return 0;
    unordered_map<int, int> cnt;
    int rep = 0, l = 0;
    long long total = 0;
    for (int r = 0; r < (int)tracks.size(); r++) {
        if (++cnt[tracks[r]] == 2) rep++;
        while (rep > limit)
            if (--cnt[tracks[l++]] == 1) rep--;
        total += r - l + 1;
    }
    return total;
}

long long countEchoStretches(const vector<int>& tracks, int k) {
    return atMostEchoes(tracks, k) - atMostEchoes(tracks, k - 1);
}
```
