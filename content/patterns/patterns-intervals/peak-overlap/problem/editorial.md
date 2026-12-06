## Intuition

The number of chairs in use changes only at meeting starts and ends. Sweep along the timeline, processing those moments in
order with a running total; the largest total seen is the answer.

## Algorithm

1. For each meeting, add events `(start, +chairs)` and `(end, -chairs)`.
2. Sort events by time; at equal times the negative change comes first, which frees chairs before new meetings take them.
3. Walk the events, updating the running total and its maximum.

## Why it's correct

Between consecutive event times the set of running meetings doesn't change, so the total in use is constant there, and the
running total after processing all events at or before time `t` equals the chairs in use during `[t, next event)`. Ordering
ends before starts at the same time makes a meeting ending at `t` not count together with one starting at `t`, matching the
half-open intervals. The peak is therefore the maximum running total.

## Complexity

- Time: $O(n \log n)$.
- Space: $O(n)$ for the events.

## Common mistakes

Processing starts before ends at equal times (example 2 would report 10). Counting meetings instead of chairs. Using `int`:
$10^5$ meetings of $10^6$ chairs can need $10^{11}$.

```cpp
long long peakChairs(const vector<vector<int>>& meetings) {
    vector<pair<long long, long long>> events;
    events.reserve(2 * meetings.size());
    for (const auto& m : meetings) {
        events.push_back({m[0], m[2]});
        events.push_back({m[1], -m[2]});
    }
    sort(events.begin(), events.end());
    long long inUse = 0, peak = 0;
    for (const auto& [t, change] : events) {
        inUse += change;
        peak = max(peak, inUse);
    }
    return peak;
}
```
