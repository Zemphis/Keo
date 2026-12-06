## Intuition

For a fixed set of workshops, the best order is by closing time (earliest first): if any order works, that one does. So go
through the workshops by closing time and try to attend each. When attending one pushes the clock past its closing time,
something must be given up, and the best thing to give up is the **longest** workshop attended so far: the count drops back
by one either way, but the longest frees the most hours for everything after.

## Algorithm

1. Sort workshop indices by `closes`.
2. For each: add its hours to `now` and push them onto a max-heap.
3. If `now > closes[i]`, pop the largest hours from the heap and subtract them from `now`.
4. Return the heap size.

## Why it's correct

Invariant: after the first `k` workshops (by closing time), the kept set `S` is feasible, as large as any feasible subset of
those `k`, and has total hours no larger than any other feasible subset of that size.

Add workshop `w`, which closes no earlier than any of them. If `S + w` finishes in time, it is feasible and one larger, so
it is optimal. If not, no feasible subset of the first `k + 1` has `|S| + 1` workshops: such a set would contain `w`
(otherwise it beats `S`), and removing `w` from it leaves a set of size `|S|` with at least the hours of `S`, so it
would finish after `closes[w]`. Dropping the longest workshop from `S + w` brings the count back to `|S|`: if it drops
`w`, `S` is unchanged; otherwise the new total is at most the hours of `S`, which already fit by an earlier closing time,
and every earlier prefix only got shorter. Removing the longest also leaves the smallest possible total for that size.

## Complexity

- Time: $O(n \log n)$.
- Space: $O(n)$.

## Common mistakes

Sorting by hours ("shortest first") ignores closing times. Sorting by closing time and simply skipping any workshop that
doesn't fit misses the swap: in `hours = [5, 1, 1, 1]`, `closes = [5, 6, 6, 6]` the 5-hour workshop fits first but blocks
three short ones. Keeping time in `int` is fine for these limits, but `long long` costs nothing.

```cpp
int maxWorkshops(const vector<int>& hours, const vector<int>& closes) {
    int n = hours.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;
    sort(order.begin(), order.end(), [&](int a, int b) { return closes[a] < closes[b]; });
    priority_queue<int> attended;
    long long now = 0;
    for (int i : order) {
        now += hours[i];
        attended.push(hours[i]);
        if (now > closes[i]) {
            now -= attended.top();
            attended.pop();
        }
    }
    return attended.size();
}
```
