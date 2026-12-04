## Intuition

Whether the stretch can continue at index `i` depends only on `readings[i]` and `readings[i - 1]`. So we never need to
look further back: one pass, remembering how long the current stretch is, is enough.

## Algorithm

1. If there are no readings, return 0.
2. Set `current = 1` and `best = 1`: the first reading is a stretch of length 1.
3. For each `i` from 1 to `n - 1`: if `|readings[i] - readings[i - 1]| <= k`, the stretch continues
   (`current += 1`); otherwise a new stretch starts here (`current = 1`). Then `best = max(best, current)`.
4. Return `best`.

```cpp
int longestSteadyRun(const vector<int>& readings, int k) {
    if (readings.empty()) return 0;
    int best = 1;
    int current = 1;
    for (size_t i = 1; i < readings.size(); ++i) {
        long long diff = (long long)readings[i] - readings[i - 1];
        if (diff < 0) diff = -diff;
        current = diff <= k ? current + 1 : 1;
        best = max(best, current);
    }
    return best;
}
```

## Why it works

Every steady stretch ends at some index. `current` is exactly the length of the longest steady stretch ending at `i`:
it extends the stretch ending at `i - 1` when the last step is small enough, and otherwise only `[readings[i]]` ends
at `i`. Taking the maximum over all `i` gives the answer.

## Complexity

- Time: $O(n)$, one pass.
- Space: $O(1)$ beyond the input.

## Common mistakes

- Returning 1 for an empty input. Check `readings.empty()` first.
- Resetting the run to 0 instead of 1 when a jump is too big. The reading where the jump lands starts a new
  stretch of its own, so the new length is 1.
- Updating `best` only when a stretch breaks. A stretch that runs to the end of the array is then never counted;
  update `best` on every step (or once more after the loop).
