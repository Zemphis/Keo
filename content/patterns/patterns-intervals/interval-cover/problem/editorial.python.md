## Intuition

Build the recording from the start. Whatever has been covered so far is a prefix `[0, covered]`. The next clip must connect
to it (start at or before `covered`), and among those, the one that ends latest is never a worse choice than any other.

## Algorithm

1. Sort clips by start.
2. `covered = 0`, `chosen = 0`, pointer `i = 0`.
3. While `covered < match_length`: move `i` over every clip with `start <= covered`, tracking the largest end. If the largest
   end doesn't exceed `covered`, return `-1`. Otherwise `covered` becomes that end and `chosen` increases.

## Why it's optimal

Take any valid set of clips, ordered by start. Claim: after `k` choices, greedy's `covered` is at least as large as the end
of that set's first `k` clips combined. For `k = 1`, the set's first clip starts at 0, so greedy considered it and chose
something reaching at least as far. Inductively, the set's `(k+1)`-th clip must start at or before its own `k`-clip cover,
which is at most greedy's `covered`, so greedy considered it too and reached at least as far. Hence greedy finishes using no
more clips. If greedy hits a gap, no interval starts early enough to bridge it, so no solution exists.

The pointer never moves back: clips it passed start before the current `covered`, and the farthest of them was already used.

## Complexity

- Time: $O(n \log n)$.
- Space: $O(1)$ beyond sorting.

## Common mistakes

Choosing the longest clip, or the first clip that extends the cover, instead of the farthest-reaching one. Forgetting that
the match starts at 0: if no clip starts at 0, the answer is `-1`. Comparing with `<` instead of `<=`: a clip starting exactly
at `covered` touches the covered part and is allowed.

```python
def fewest_clips(clips: list[list[int]], match_length: int) -> int:
    clips = sorted(clips)  # by start time
    covered = 0  # [0, covered] is already covered
    chosen = i = 0
    while covered < match_length:
        farthest = covered
        while i < len(clips) and clips[i][0] <= covered:  # every clip that connects to the covered part
            farthest = max(farthest, clips[i][1])
            i += 1
        if farthest == covered:  # nothing extends the cover: there is a gap
            return -1
        covered = farthest
        chosen += 1
    return chosen
```
