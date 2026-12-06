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

Writing `next[u][c] = addNode();`: if `push_back` inside `addNode` reallocates `next`, the reference on the left may
already point into freed memory. Counting only words that **end** at the node gives the number of exact matches, not
prefix matches.

```cpp
vector<int> prefixCounts(const vector<string>& words, const vector<string>& queries) {
    vector<array<int, 26>> next;
    vector<int> passing;
    auto addNode = [&]() {
        array<int, 26> empty;
        empty.fill(-1);
        next.push_back(empty);
        passing.push_back(0);
        return (int)next.size() - 1;
    };
    addNode();
    for (const string& w : words) {
        int u = 0;
        for (char ch : w) {
            int c = ch - 'a';
            if (next[u][c] == -1) {
                int v = addNode();
                next[u][c] = v;
            }
            u = next[u][c];
            passing[u]++;
        }
    }
    vector<int> result;
    for (const string& q : queries) {
        int u = 0;
        for (char ch : q) {
            u = next[u][ch - 'a'];
            if (u == -1) break;
        }
        result.push_back(u == -1 ? 0 : passing[u]);
    }
    return result;
}
```
