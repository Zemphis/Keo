---
id: group-by-key
version: 1
---

# Grouping by a canonical key

"Group these items so that equivalent ones end up together" is solved by inventing a **key**: a value that is the same
for all equivalent items and different otherwise. Then a hash map from key to group does all the work in one pass. The
art is in the key.

## The template

```python
groups: dict = {}                              # key -> list of its items
for item in items:
    groups.setdefault(canonical_key(item), []).append(item)
result = list(groups.values())
```

A Python `dict` remembers **insertion order**, so the groups come out in **order of first appearance**, and items within
each group stay in input order. That gives a deterministic answer without sorting. (Languages whose hash maps have no
order, like C++'s `unordered_map`, store each group's index in a separate list to get the same effect.)
`collections.defaultdict(list)` does the same as `setdefault` with less typing.

## Choosing the key

Ask: "what stays the same across all items I consider equivalent, and changes otherwise?"

| Items are equivalent when…                     | Canonical key                                             |
| ---------------------------------------------- | --------------------------------------------------------- |
| they are anagrams (same letters, same counts)  | letters sorted, or the 26 counts joined into a string     |
| they use the same **set** of letters           | a 26-bit mask of letters present                          |
| they are rotations of each other               | the smallest rotation                                     |
| they differ by a constant shift ("abc", "bcd") | differences between consecutive letters                   |
| points lie on the same line through the origin | slope as a reduced fraction (divide by gcd, fix the sign) |

Check both directions: equivalent items **must** get equal keys, and non-equivalent items **must not**. A sum of letter
codes, for example, is equal for anagrams but also for unrelated words ("ad" and "bc"), so it is not a valid key.

## Cost

Building the key usually dominates: sorting letters costs $O(L \log L)$ per word, a count signature or a bitmask
$O(L)$. With $n$ words of length up to $L$, the whole grouping is $O(nL)$ or $O(nL \log L)$, plus average $O(1)$ hash
operations per word.

> [!tip] Bitmasks as keys
> For "same set of letters", `mask |= 1 << (ord(c) - ord("a"))` over the word's letters gives a compact, exact int key.
> `frozenset(word)` works too and reads more clearly.

> [!question]- Do "tool" and "lot" belong together when grouping by letter set? By anagram?
> By letter set, yes: both use {l, o, t}. As anagrams, no: "tool" has two o's and an extra letter.

## Key takeaways

- Map each item to a canonical key; equal keys form a group.
- A dict keeps groups in first-appearance order and items in input order; return `list(groups.values())`.
- A key must be equal for all equivalent items and different for non-equivalent ones; test both directions.
- Common keys: sorted letters, count signatures, letter-set bitmasks, normalised differences or fractions.
