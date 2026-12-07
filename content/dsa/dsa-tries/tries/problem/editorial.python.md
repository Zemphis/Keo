## Intuition

Comparing every query with every word is up to $4 \times 10^8$ string checks. Words that start the same way share their
prefix, and a trie stores each shared prefix once. If every node remembers how many words pass through it, a query is
answered by walking to its node and reading that count.

## Algorithm

1. Build a trie of `words`. While inserting a word, increment `passing` on every node of its path (not the root).
2. For each query, walk from the root. If a needed child is missing, the answer is 0. Otherwise, the answer is
   `passing` at the final node.

## Why it's correct

A word has the query as a prefix exactly when the word's path goes through the query's node, and `passing` counts
exactly those paths, once per inserted word (so duplicates count every time).

## Complexity

- Time: $O(W + Q)$, where $W$ and $Q$ are the total lengths of the words and queries.
- Space: $O(26 \cdot W)$ for the trie nodes.

## Common mistakes

Counting only words that **end** at the node gives the number of exact matches, not
prefix matches.

```python
def prefix_counts(words: list[str], queries: list[str]) -> list[int]:
    # Trie as nested dicts. Each node stores how many words pass through it under the key "#".
    root: dict = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {"#": 0})
            node["#"] += 1
    result = []
    for q in queries:
        node = root
        for ch in q:
            node = node.get(ch)
            if node is None:
                break
        result.append(0 if node is None else node["#"] if q else len(words))
    return result
```
