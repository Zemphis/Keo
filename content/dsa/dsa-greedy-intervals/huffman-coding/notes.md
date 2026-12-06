---
id: huffman-coding
version: 1
---

# Huffman coding

Text stored with a fixed number of bits per character (8 for ASCII) wastes space when some characters are far more
common than others. **Huffman coding** gives frequent characters short codes and rare characters long ones, producing
the shortest possible prefix-free code. It is also the cleanest example of a powerful greedy rule: **always merge the
two smallest**.

## Prefix-free codes

With variable-length codes, decoding needs to know where one code ends. A code is **prefix-free** when no codeword is a
prefix of another, for example `a = 0`, `b = 10`, `c = 11`. Then `01011` decodes uniquely as `0 | 10 | 11` = "abc".

A prefix-free code is a binary tree: each character is a leaf, each left edge is a `0` and each right edge a `1`, and a
character's code is the path from the root to its leaf. Leaves can't be on each other's paths, which is exactly the
prefix-free property.

The cost of a code is the total number of bits for the whole text:

$$\text{cost} = \sum_{c} \text{freq}(c) \times \text{depth}(c).$$

## The algorithm

1. Put every character in a **min-heap** keyed by frequency, as a single-node tree.
2. Repeatedly remove the two trees with the smallest frequencies, join them under a new root whose frequency is their
   sum, and push it back.
3. When one tree remains, it is the Huffman tree.

```cpp
long long huffmanCost(const std::vector<long long>& freq) {        // assumes at least two symbols
    std::priority_queue<long long, std::vector<long long>, std::greater<long long>> pq(freq.begin(), freq.end());
    long long cost = 0;
    while (pq.size() > 1) {
        long long a = pq.top(); pq.pop();
        long long b = pq.top(); pq.pop();
        cost += a + b;          // every symbol under this merge gets one bit deeper
        pq.push(a + b);
    }
    return cost;
}
```

**Why the sum of merges is the cost:** each merge pushes every symbol inside the two merged trees one level deeper, adding
their total frequency to the bit count. Adding up all merge totals adds each symbol's frequency once per level of depth,
which is exactly $\sum \text{freq} \times \text{depth}$.

Example with frequencies a: 5, b: 2, c: 1, d: 1. Merge c + d = 2, then b + (cd) = 4, then a + (bcd) = 9. Cost
$2 + 4 + 9 = 15$ bits; codes like a = `0`, b = `10`, c = `110`, d = `111`. Fixed 2-bit codes would need $9 \times 2 = 18$
bits.

Cost: $O(n \log n)$ for $n$ symbols.

## Why merging the two smallest is right

An exchange argument in two observations:

- In some optimal tree, the two least frequent symbols are **siblings at the deepest level**: if a more frequent symbol
  sat deeper, swapping it with a rarer one couldn't increase the cost.
- Merging those two into one "super-symbol" leaves a smaller problem of the same kind, whose optimal tree extends to an
  optimal tree for the original.

So committing to the merge never loses optimality, and the greedy repeats it.

## The same pattern elsewhere

"Repeatedly combine two items, paying their combined size" problems all use the same heap loop:

- merging sorted files or piles where merging sizes $x$ and $y$ costs $x + y$ (minimum total cost to merge everything);
- joining ropes or sticks with cost equal to the combined length.

Merging the two smallest keeps big totals from being paid many times.

> [!warning] Not the adjacent-only version
> If only **neighbouring** piles may be merged, the heap greedy no longer applies; that version needs interval DP.

> [!question]- Piles of size 4, 3, 2 and 6 are merged, paying the combined size each time. What is the minimum total cost?
> Merge 2 + 3 = 5, then 4 + 5 = 9, then 6 + 9 = 15: total 29.

## Key takeaways

- Prefix-free codes are binary trees with symbols at the leaves; cost = sum of frequency × depth.
- Huffman: repeatedly merge the two lowest-frequency trees with a min-heap; $O(n \log n)$.
- The total cost equals the sum of all merge totals.
- Exchange argument: the two rarest symbols can be deepest siblings in an optimal tree.
- The same "merge the two smallest" loop solves minimum-cost merging of piles, files or ropes (when any two may merge).
