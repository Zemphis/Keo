## Intuition

Free slots are the gaps in the union of the bookings. Merging overlapping bookings is easiest after sorting by start
time: walk through them while tracking `busy_until`, the latest end seen so far. A booking starting after `busy_until`
means the stretch between them was free.

## Algorithm

1. Sort bookings by start.
2. `busy_until = 0`. For each booking `[s, e)`:
   - if `s > busy_until`, the gap `[busy_until, s)` is a free slot; count it if `s - busy_until >= min_length`;
   - `busy_until = max(busy_until, e)`.
3. The stretch `[busy_until, day_length)` is free if non-empty; count it if long enough.

## Why it's correct

After processing the bookings that start before time `t`, `busy_until` is the end of the merged block containing them
(or 0). A gap appears exactly when the next booking starts strictly after that block ends, and because bookings are
sorted by start, no later booking can fill it. Each gap is maximal: it is bounded by booked time (or the start/end of the
day) on both sides. Half-open bookings mean `s == busy_until` is not a gap.

## Complexity

- Time: $O(n \log n)$ for sorting.
- Space: $O(1)$ beyond the sorted copy.

## Common mistakes

Setting `busy_until = e` instead of the maximum, which breaks on nested bookings. Forgetting the free stretch at the end
of the day or at the very start (handled by starting `busy_until` at 0). Counting zero-length gaps when one booking ends
exactly as the next begins.

```python
def count_free_slots(bookings: list[list[int]], day_length: int, min_length: int) -> int:
    count = 0
    busy_until = 0  # end of the merged block so far
    for start, end in sorted(bookings):  # by start time
        if start > busy_until and start - busy_until >= min_length:  # free gap before this booking
            count += 1
        busy_until = max(busy_until, end)
    if day_length - busy_until >= min_length:  # free time at the end of the day
        count += 1
    return count
```
