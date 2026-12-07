---
id: hashing-pattern
version: 1
---

# Recognising hash map problems

Hash maps turn "search the whole array" into a single $O(1)$ lookup, which is why so many $O(n^2)$ brute forces collapse
to $O(n)$ with one. The recognition skill is spotting which of four standard shapes a problem has, and the design skill
is choosing the **key**.

## The four shapes

**1. Seen before / complement.** For each element, ask whether something related to it appeared earlier: the same
value (duplicates), its complement (`target - x` for pair sums), its reverse, its partner. Check, then insert.

**2. Counting frequencies.** "Most common", "appears exactly k times", "first unique", "can these letters build that
word": a map from value to count.

**3. Grouping by a canonical key.** Items that should be treated as equivalent are mapped to the same key, so they collide
on purpose: anagrams share their sorted letters, words with the same letter **set** share a bitmask, points on the same
line share a reduced slope.

**4. Prefix states.** Store each running state (prefix sum, prefix sum modulo k, a balance counter) the first time it
appears or how often. Two equal states mean the stretch between them has a "zero" property: zero sum, sum divisible by k,
balanced counts.

## Designing the key

A good key is **canonical** (equivalent items always produce the same key), **discriminating** (different items rarely do),
and **cheap** to build.

| Equivalence                                  | Key                                    | Cost per item           |
| -------------------------------------------- | -------------------------------------- | ----------------------- |
| Same letters with the same counts (anagrams) | sorted string, or a 26-count signature | $O(L \log L)$ or $O(L)$ |
| Same set of letters, counts ignored          | 26-bit mask                            | $O(L)$                  |
| Same multiset of small numbers               | sorted tuple                           | $O(k \log k)$           |
| Pair of integers                             | the tuple `(a, b)`                     | $O(1)$                  |
| Several equal-difference counters            | tuple of differences                   | $O(1)$                  |

In Python any **hashable** value can be a key: numbers, strings, and tuples of them. Lists can't (they can change), so
turn a list into a tuple first: `groups[tuple(sorted(word))].append(word)`. (C++ has to pack pairs into a 64-bit
integer or write a hash; Python's tuples make that unnecessary.)

## When something else is better

- Keys are small integers (letters, values up to $10^6$): a plain **array** of counts is faster than a hash map.
- You need order (smallest key, nearest key, ranges): sorting, or a sorted list with `bisect`.
- Memory is tight and the data can be sorted: sort and scan neighbours, $O(1)$ extra space.

## Order of operations

For "pairs" questions, **check before inserting** the current element, so an element never pairs with itself and each
pair `i < j` is seen exactly once (when `j` is processed). For counting pairs with duplicates, add the **count** of
matching earlier elements rather than 1.

> [!tip] Say the key out loud
> "I'll map each word to the bitmask of its letters; words with equal masks go in one group." Naming the key is most of
> the solution, and it shows the interviewer you've recognised the pattern.

## Key takeaways

- Four shapes: seen-before/complement, counting, grouping by canonical key, prefix states.
- A key must be canonical, discriminating and cheap; use tuples for composite keys.
- Check before inserting for pair problems; add counts, not 1, when duplicates matter.
- Prefer a count list for small integer keys, and sorting or `bisect` when order matters.
