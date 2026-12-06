## Intuition

To keep the worst delay small, the job whose customer arrives soonest should not wait behind jobs whose customers come
later. That suggests printing in order of deadline, and an exchange argument confirms it.

## Algorithm

1. Sort the jobs by deadline.
2. Print them back to back, tracking the finish time, and record the largest `finish - deadline` (at least 0).

## Why it's correct

Take any order with two neighbouring jobs `a, b` where `deadline[a] > deadline[b]`. Swap them. Jobs before and after the
pair finish at the same times. Job `b` now finishes earlier, so its delay can't grow. Job `a` now finishes when `b`
used to, and since its deadline is later than `b`'s, its new delay is at most `b`'s old delay. So the largest delay
doesn't increase. Swapping out-of-order neighbours until none remain (as bubble sort would) reaches deadline order, so
deadline order is at least as good as any order.

## Complexity

- Time: $O(n \log n)$.
- Space: $O(n)$ for the order.

## Common mistakes

Sorting by duration (that minimises the **total** completion time, a different goal). Using `int` for the running time:
$10^5$ jobs of $10^6$ minutes reach $10^{11}$. Starting `worst` at a negative value instead of 0, which would report
early finishes as negative delays.

```cpp
long long minWorstDelay(const vector<int>& durations, const vector<int>& deadlines) {
    int n = durations.size();
    vector<int> order(n);
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int a, int b) { return deadlines[a] < deadlines[b]; });
    long long time = 0, worst = 0;
    for (int i : order) {
        time += durations[i];
        worst = max(worst, time - deadlines[i]);
    }
    return worst;
}
```
