## Intuition

Only the best `k` players matter. Keep them in a heap whose top is the **worst** of the kept players; whenever the heap
grows past `k`, evict that top. At the end the heap holds exactly the top `k`.

## Algorithm

1. Define `better(a, b)`: higher score, or equal score and smaller index.
2. Use `better` as the `priority_queue` comparator. The queue puts on top the element that compares "largest", which with
   this comparator is the worst-ranked player.
3. Push each player; pop when the size exceeds `k`.
4. Pop all (worst first) and reverse to get first place first.

## Why it's correct

Invariant: after processing players `0..i`, the heap holds the best `min(k, i + 1)` of them. Adding player `i + 1` gives
`k + 1` candidates for the new top `k`; the worst of them can't be in it, and it is exactly the heap's top. The
comparator includes the tie rule, so "worst" is unambiguous.

## Complexity

- Time: $O(n \log k)$.
- Space: $O(k)$.

## Common mistakes

Using `std::greater` on scores only, which ignores the registration tie-break. Getting the comparator backwards, so the
heap evicts the best player. Forgetting to reverse the popped order.

```cpp
vector<int> topScorers(const vector<int>& scores, int k) {
    auto better = [&](int a, int b) {
        if (scores[a] != scores[b]) return scores[a] > scores[b];
        return a < b;
    };
    priority_queue<int, vector<int>, decltype(better)> kept(better);
    for (int i = 0; i < (int)scores.size(); i++) {
        kept.push(i);
        if ((int)kept.size() > k) kept.pop();
    }
    vector<int> result;
    while (!kept.empty()) {
        result.push_back(kept.top());
        kept.pop();
    }
    reverse(result.begin(), result.end());
    return result;
}
```
