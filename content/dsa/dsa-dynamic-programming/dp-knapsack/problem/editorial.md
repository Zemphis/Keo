## Intuition

Each act is booked or not, fees add up against a fixed budget, and we maximise total draw: a 0/1 knapsack. Greedy by
draw per fee fails (an expensive act with a great ratio can crowd out two cheaper acts that together draw more), so use
the knapsack DP over budgets.

## The DP

- **State**: `best[w]` = largest total draw using the acts considered so far with total fees at most `w`.
- **Transition** for act `i`: `best[w] = max(best[w], best[w - fee[i]] + draw[i])` when `w >= fee[i]`.
- **Order**: loop `w` **downward** for each act so `best[w - fee[i]]` still refers to the acts before `i`, booking each
  act at most once.
- **Answer**: `best[budget]`.

## Why it's correct

For every budget `w`, the best selection among the first `i` acts either skips act `i` (value `best[w]` from before) or
books it, leaving `w - fee[i]` for the earlier acts (value `best[w - fee[i]]` from before, plus `draw[i]`). Looping
downward reads the "before" values because smaller budgets haven't been updated for act `i` yet.

## Complexity

- Time: $O(n \cdot B)$, at most $10^6$ steps.
- Space: $O(B)$.

## Common mistakes

Looping `w` upward, which lets the same act be booked repeatedly. Using `int`: 100 acts with $10^6$ draw each is $10^8$,
which fits, but `long long` is the safe habit for sums. Trying a greedy by ratio.

```cpp
long long bestLineup(const vector<int>& fee, const vector<int>& draw, int budget) {
    vector<long long> best(budget + 1, 0);
    for (size_t i = 0; i < fee.size(); i++)
        for (int w = budget; w >= fee[i]; w--)
            best[w] = max(best[w], best[w - fee[i]] + draw[i]);
    return best[budget];
}
```
