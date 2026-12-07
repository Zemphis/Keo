## Intuition

The brute force compares every message with every earlier one: $O(n^2)$ comparisons. But for message `i` the
question is just "did the reverse of this word appear before?", which is a membership test. A hash set of the
earlier words answers it in $O(1)$ on average.

## Algorithm

1. Create an empty `set` of earlier messages.
2. For each index `i` in order:
   1. Build `reversed`, the reverse of `words[i]`.
   2. If the set contains `reversed`, return `i`.
   3. Insert `words[i]` into the set.
3. Return `-1`.

```python
def first_echo(words: list[str]) -> int:
    earlier = set()  # every message seen before index i
    for i, word in enumerate(words):
        if word[::-1] in earlier:
            return i
        # Add after the lookup so a palindrome can't match itself.
        earlier.add(word)
    return -1
```

## Why it works

When we reach index `i`, the set holds exactly `words[0..i-1]`, so the lookup succeeds precisely when some earlier
message equals the reverse of `words[i]`, which is the definition of an echo. We scan indices in increasing order
and return at the first success, so the returned index is the smallest one.

## Complexity

With $n$ words of length at most $L$ (here $L \le 20$):

- Time: $O(n \cdot L)$ on average: reversing, hashing and comparing a word all take $O(L)$. Since $L$ is bounded,
  this is $O(n)$.
- Space: $O(n \cdot L)$ for the set.

## Common mistake

Inserting `words[i]` **before** the lookup. Then any palindrome, such as `"level"` at index 0, finds itself in the
set and is wrongly reported as an echo. Look up first, insert second.
