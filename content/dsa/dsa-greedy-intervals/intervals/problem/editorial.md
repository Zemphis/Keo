## Intuition

Free slots are the gaps in the union of the bookings. Merging overlapping bookings is easiest after sorting by start
time: walk through them while tracking `busyUntil`, the latest end seen so far. A booking starting after `busyUntil`
means the stretch between them was free.

## Algorithm

1. Sort bookings by start.
2. `busyUntil = 0`. For each booking `[s, e)`:
   - if `s > busyUntil`, the gap `[busyUntil, s)` is a free slot; count it if `s - busyUntil >= minLength`;
   - `busyUntil = max(busyUntil, e)`.
3. The stretch `[busyUntil, dayLength)` is free if non-empty; count it if long enough.

## Why it's correct

After processing the bookings that start before time `t`, `busyUntil` is the end of the merged block containing them
(or 0). A gap appears exactly when the next booking starts strictly after that block ends, and because bookings are
sorted by start, no later booking can fill it. Each gap is maximal: it is bounded by booked time (or the start/end of the
day) on both sides. Half-open bookings mean `s == busyUntil` is not a gap.

## Complexity

- Time: $O(n \log n)$ for sorting.
- Space: $O(1)$ beyond the sorted copy.

## Common mistakes

Setting `busyUntil = e` instead of the maximum, which breaks on nested bookings. Forgetting the free stretch at the end
of the day or at the very start (handled by starting `busyUntil` at 0). Counting zero-length gaps when one booking ends
exactly as the next begins.

```cpp
int countFreeSlots(vector<vector<int>> bookings, int dayLength, int minLength) {
    sort(bookings.begin(), bookings.end());
    int count = 0;
    long long busyUntil = 0;
    for (const auto& b : bookings) {
        if (b[0] > busyUntil && b[0] - busyUntil >= minLength) count++;
        busyUntil = max(busyUntil, (long long)b[1]);
    }
    if (dayLength - busyUntil >= minLength) count++;
    return count;
}
```
