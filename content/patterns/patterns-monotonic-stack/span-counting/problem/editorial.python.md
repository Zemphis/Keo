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

```python
def next_higher_checkpoint(elevation: list[int]) -> list[int]:
    n = len(elevation)
    answer = [-1] * n
    waiting = []  # checkpoints still looking for a higher one; heights non-increasing upward
    for k in range(2 * n):  # two laps: the second lets late checkpoints see early ones
        i = k % n
        while waiting and elevation[waiting[-1]] < elevation[i]:
            answer[waiting.pop()] = i
        if k < n:  # each checkpoint waits once
            waiting.append(i)
    return answer
```
