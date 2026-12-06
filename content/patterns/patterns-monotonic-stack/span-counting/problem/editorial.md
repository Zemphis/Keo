## Intuition

Without the loop, this is "next greater element", solved by a stack of checkpoints waiting for a higher one. The loop adds
one twist: a checkpoint near the end may find its answer near the start. Walking the array **twice** gives every checkpoint
the chance to look at everything after it, including the wrap-around.

## Algorithm

1. For `k` from `0` to `2n - 1`, let `i = k % n`.
2. While the top waiting checkpoint is strictly lower than `elevation[i]`, answer it with `i` and pop it.
3. Push `i` only during the first lap (`k < n`).

Checkpoints never popped keep `-1`.

## Why it's correct

During the first lap each checkpoint `j` joins the stack. From then on, the loop visits every checkpoint after `j` in trail
order (the rest of the first lap, then the second lap up to `j` itself), so the first strictly higher one, if any, pops `j`
and records itself: it is first because any strictly higher checkpoint earlier on the way would have popped `j` sooner.
After two laps every checkpoint has been seen from every other, so an unanswered one has nothing strictly higher anywhere.

## Complexity

- Time: $O(n)$: $2n$ iterations, each index pushed once and popped at most once.
- Space: $O(n)$.

## Common mistakes

Pushing during the second lap as well, which adds duplicate entries and wrong answers. Using `<=` so that equal heights
count as higher. Returning the height instead of the index.

```cpp
vector<int> nextHigherCheckpoint(const vector<int>& elevation) {
    int n = elevation.size();
    vector<int> answer(n, -1);
    vector<int> waiting;
    for (int k = 0; k < 2 * n; k++) {
        int i = k % n;
        while (!waiting.empty() && elevation[waiting.back()] < elevation[i]) {
            answer[waiting.back()] = i;
            waiting.pop_back();
        }
        if (k < n) waiting.push_back(i);
    }
    return answer;
}
```
