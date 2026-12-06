## Intuition

Whether a reading survives depends only on its value and on the **last kept** reading. So scan once with a read index
and write survivors to the front with a write index: the finished log grows at the front while unread readings wait
further right.

## Algorithm

1. `write = 0`.
2. For each `read`: skip the reading if it is outside `[lo, hi]`, or if `write > 0` and it equals
   `readings[write - 1]`. Otherwise copy it to `readings[write]` and increment `write`.
3. `readings.resize(write)`.

## Why it's correct

Invariant: `readings[0..write)` is exactly the cleaned log of `readings[0..read)`. A kept reading is compared with
`readings[write - 1]`, the last **kept** reading, which is what rule 2 asks for (not the previous raw reading, which may
have been a glitch). Since `write <= read`, no unread reading is overwritten.

## Complexity

- Time: $O(n)$.
- Space: $O(1)$ extra.

## Common mistake

Comparing with `readings[read - 1]` instead of the last kept value. In `[21, 99, 21]` with `hi = 50`, the raw
neighbour of the second 21 is 99, so that version would wrongly keep both 21s.

```cpp
void cleanReadings(vector<int>& readings, int lo, int hi) {
    int write = 0;
    for (int read = 0; read < (int)readings.size(); read++) {
        int v = readings[read];
        if (v < lo || v > hi) continue;
        if (write > 0 && v == readings[write - 1]) continue;
        readings[write++] = v;
    }
    readings.resize(write);
}
```
