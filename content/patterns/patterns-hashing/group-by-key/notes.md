---
id: group-by-key
version: 1
---

# Grouping by a canonical key

"Group these items so that equivalent ones end up together" is solved by inventing a **key**: a value that is the same
for all equivalent items and different otherwise. Then a hash map from key to group does all the work in one pass. The
art is in the key.

## The template

```cpp
std::unordered_map<Key, int> groupOf;          // key -> index of its group in `groups`
std::vector<std::vector<std::string>> groups;
for (const std::string& item : items) {
    Key k = canonicalKey(item);
    auto it = groupOf.find(k);
    if (it == groupOf.end()) {                 // first item with this key: new group
        groupOf[k] = groups.size();
        groups.push_back({});
        it = groupOf.find(k);
    }
    groups[it->second].push_back(item);
}
```

Storing the group's **index** (rather than the group itself) in the map keeps the output in **order of first appearance**,
and items within each group stay in input order. That gives a deterministic answer without sorting.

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
> For "same set of letters", `int mask = 0; for (char c : w) mask |= 1 << (c - 'a');` gives a compact, exact key.
> `unordered_map<int, …>` hashes it directly.

> [!question]- Do "tool" and "lot" belong together when grouping by letter set? By anagram?
> By letter set, yes: both use {l, o, t}. As anagrams, no: "tool" has two o's and an extra letter.

## Key takeaways

- Map each item to a canonical key; equal keys form a group.
- Store group indices in the map to keep groups in first-appearance order and items in input order.
- A key must be equal for all equivalent items and different for non-equivalent ones; test both directions.
- Common keys: sorted letters, count signatures, letter-set bitmasks, normalised differences or fractions.
