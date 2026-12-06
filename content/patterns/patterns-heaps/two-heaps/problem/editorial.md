## Intuition

Sorting each window costs $O(k \log k)$ per window, up to $10^{10}$ operations in total. Keep the window split into a lower
and an upper half in two heaps, so the median is always at the tops. Sliding the window inserts one reading and removes one;
insertion is easy, and removal uses **lazy deletion** because `priority_queue` can't delete from the middle.

## The structure

- `low` (max-heap) holds the lower half, `high` (min-heap) the upper half, with every value in `low` `<=` every value in
  `high`.
- Live sizes are tracked separately (`lowSize`, `highSize`) and kept so that `lowSize` equals `highSize` or exceeds it by one.
- `pending[x]` counts copies of `x` that left the window but are still physically in a heap.

**Insert** `x`: push it into `low` if `x <= low.top()`, otherwise into `high`; rebalance.

**Erase** `x`: increment `pending[x]` and decrement the live size of the half it belongs to (`x <= low.top()` means the lower
half). If it is on top, prune that heap. Rebalance.

**Prune** a heap: while its top is pending, pop it and decrement its pending count.

**Rebalance**: move one top across if the live sizes drift, then prune the heap that lost its top so the next top is live.

**Median**: `low.top()` for odd `k`, otherwise the average of both tops as doubles.

## Why it's correct

The invariants (ordering between halves and balanced live sizes) are restored after every operation, and the tops of both
heaps are always live after pruning, so they are the true middle elements of the window. Stale values deep inside a heap are
never read; they are removed when they surface. A value counted as pending is erased from the half whose ordering
condition it satisfies, which is the half it was inserted into, because equal values are routed the same way on insertion.

## Complexity

- Time: $O(n \log n)$ in the worst case (each reading is pushed and popped a constant number of times).
- Space: $O(n)$.

## Common mistakes

Balancing with `heap.size()` instead of live sizes. Computing `(a + b) / 2` in `int`: two readings near $2^{31}$ overflow,
and integer division drops the `.5`. Forgetting to prune after moving a top across, which can leave a stale value on top.

```cpp
struct WindowMedian {
    priority_queue<int> low;
    priority_queue<int, vector<int>, greater<int>> high;
    unordered_map<int, int> pending;
    int lowSize = 0, highSize = 0;

    template <class Heap>
    void prune(Heap& h) {
        while (!h.empty()) {
            auto it = pending.find(h.top());
            if (it == pending.end()) break;
            if (--it->second == 0) pending.erase(it);
            h.pop();
        }
    }
    void rebalance() {
        if (lowSize > highSize + 1) {
            high.push(low.top()); low.pop(); lowSize--; highSize++; prune(low);
        } else if (lowSize < highSize) {
            low.push(high.top()); high.pop(); highSize--; lowSize++; prune(high);
        }
    }
    void insert(int x) {
        if (low.empty() || x <= low.top()) { low.push(x); lowSize++; }
        else { high.push(x); highSize++; }
        rebalance();
    }
    void erase(int x) {
        pending[x]++;
        if (x <= low.top()) { lowSize--; if (x == low.top()) prune(low); }
        else { highSize--; if (!high.empty() && x == high.top()) prune(high); }
        rebalance();
    }
    double median(int k) const {
        if (k % 2) return low.top();
        return ((double)low.top() + high.top()) / 2;
    }
};

vector<double> windowMedians(const vector<int>& readings, int k) {
    WindowMedian w;
    vector<double> result;
    for (int i = 0; i < k; i++) w.insert(readings[i]);
    result.push_back(w.median(k));
    for (int i = k; i < (int)readings.size(); i++) {
        w.insert(readings[i]);
        w.erase(readings[i - k]);
        result.push_back(w.median(k));
    }
    return result;
}
```
