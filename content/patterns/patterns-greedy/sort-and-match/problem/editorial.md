## Intuition

The loosest bolt is the easiest to satisfy, so it should get the cheapest wrench that works; stronger wrenches are worth
saving for tighter bolts. Sorting both lists turns this into a single pass.

## Algorithm

1. Sort `torque` and `wrenches` ascending.
2. Keep `i`, the loosest bolt not yet loosened. For each wrench from weakest to strongest: if it reaches `torque[i]`, use it
   and move `i` forward; otherwise discard it.
3. Return the number of bolts loosened.

## Why it's correct

A wrench weaker than the loosest remaining bolt is weaker than every remaining bolt, so discarding it loses nothing. When a
wrench `w` does reach the loosest bolt `a`, it's the weakest such wrench left. Take any best assignment of the remaining
wrenches and bolts. If `w` is unused there, give `w` to `a` instead of `a`'s current wrench (or add the pair), which is no
worse. If `w` serves another bolt `b`, then `a`'s wrench, if any, reaches `a`, so it is at least `w` (the weakest wrench
that does) and therefore reaches `b` too; swapping the two wrenches keeps every pair valid. If `a` had no wrench, give `w`
to `a` and drop `b`: same count. Either way some best assignment pairs `w` with `a`,
and the rest is the same problem on fewer items.

## Complexity

- Time: $O(n \log n + m \log m)$ for the sorts, plus a linear walk.
- Space: $O(n + m)$ for the sorted copies.

## Common mistakes

Giving each bolt the **strongest** wrench, which wastes it. Walking the bolts and searching the wrench list for each one in
$O(m)$ (quadratic). Forgetting empty lists.

```cpp
int maxRepairs(const vector<int>& torque, const vector<int>& wrenches) {
    vector<int> need = torque, have = wrenches;
    sort(need.begin(), need.end());
    sort(have.begin(), have.end());
    int i = 0, repaired = 0;
    for (int w : have)
        if (i < (int)need.size() && w >= need[i]) {
            repaired++;
            i++;
        }
    return repaired;
}
```
