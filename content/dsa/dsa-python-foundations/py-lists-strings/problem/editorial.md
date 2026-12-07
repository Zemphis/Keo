## Intuition

The label is built run by run, so find the runs: a run ends where the next letter differs, or where the string ends.
Since Python strings can't be changed, collect the pieces in a list and join them once.

## Algorithm

1. Keep `start`, the index where the current run began.
2. For each index `i` from 1 to `len(s)`: if `i == len(s)` or `s[i] != s[start]`, the run `s[start:i]` is over. Add
   `s[start]`, plus `str(i - start)` when the run is longer than 1, then set `start = i`.
3. Return `"".join(pieces)`.

## Why it's correct

Every index belongs to exactly one run, and the loop closes a run exactly when the letter changes or the text ends, so
each run is written once, in order, with its true length. Runs of length 1 get no number, as the rules ask.

## Complexity

- Time: $O(n)$: one pass, plus a join over at most $2n$ characters.
- Space: $O(n)$ for the pieces.

## Common mistakes

Forgetting the last run (handle `i == len(s)` inside the loop, or add it after the loop). Writing the count for runs
of length 1. Building the result with `+=` works on most inputs but may be quadratic. Counts can have several digits:
twelve b's become `"b12"`.

```python
def squeeze_runs(s: str) -> str:
    pieces = []
    start = 0
    for i in range(1, len(s) + 1):
        if i == len(s) or s[i] != s[start]:
            pieces.append(s[start])
            if i - start > 1:
                pieces.append(str(i - start))
            start = i
    return "".join(pieces)
```
