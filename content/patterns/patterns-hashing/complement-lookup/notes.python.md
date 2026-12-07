---
id: complement-lookup
version: 1
---

# Complement lookups

For each element, its "partner" is often fully determined: the value that would complete a target sum, the reverse of a
word, a key that unlocks it. Instead of searching the array for the partner, keep everything seen so far in a hash
structure and ask in $O(1)$ whether the partner has appeared. This one idea turns $O(n^2)$ pair searches into $O(n)$.

## The template

```python
from collections import defaultdict

seen = defaultdict(int)       # value -> how many times seen so far
pairs = 0
for x in a:
    pairs += seen.get(target - x, 0)   # pair x with every earlier partner
    seen[x] += 1                       # then record x
```

Three decisions make or break this loop.

**Check, then insert.** Looking up the partner before inserting `x` means `x` can never pair with itself (important when
`x == target - x`), and each pair `i < j` is found exactly once, when the later element is processed.

**Set or map.** "Does any pair exist?" or "return the first pair" needs only a set (or a map to an index). "How many pairs?"
needs counts, because a value seen three times forms three different pairs with a new partner.

**What to store.** Store whatever the answer needs: a count for counting, an index for returning positions (the first or
last index, depending on what is asked), or the element itself.

## Variations

| Partner of x                | Question                         |
| --------------------------- | -------------------------------- |
| `target - x`                | pairs with a given sum           |
| `x - k` and `x + k`         | pairs with difference k          |
| reverse of a word           | pairs of words that are reverses |
| `target / x` (if divisible) | pairs with a given product       |
| `x` itself                  | duplicates                       |

## Why not sort and use two pointers?

For sums, sorting plus two pointers also works in $O(n \log n)$ with $O(1)$ extra space. The hash approach is $O(n)$ time
and $O(n)$ space, keeps the original positions, and works when "partner" isn't about order at all (reverses, keys). Mention
both and pick based on what the problem returns.

> [!warning] Don't create keys while looking up
> With a `defaultdict`, `seen[target - x]` inserts the partner with count 0 even when it was never seen, which wastes
> memory (and would break "does it exist?" checks). Read with `seen.get(target - x, 0)` instead.

> [!question]- Values [3, 3, 3] and target 6: how many pairs, and what does the counting loop add at each step?
> 3 pairs. It adds 0, then 1 (the first 3), then 2 (the first two 3s).

## Key takeaways

- For each element, look up its determined partner among the earlier elements, then record the element.
- Checking before inserting prevents self-pairs and counts each pair once.
- Store counts to count pairs with duplicates; store indices to return positions.
- $O(n)$ time and $O(n)$ space.
