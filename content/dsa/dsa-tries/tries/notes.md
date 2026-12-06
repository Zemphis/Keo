---
id: tries
version: 1
---

# Tries

A **trie** (prefix tree, usually pronounced "try") stores a set of strings by their characters: each edge is a letter,
and each path from the root spells a prefix. All words sharing a prefix share the path for it. That makes prefix
questions (autocomplete, "how many words start with…", word games) fast and natural.

## Structure

```
root
 ├─ a ─ p ─ p ─ l ─ e*
 │           └─ l ─ y*
 └─ b ─ a ─ t*
```

`*` marks nodes where a word ends ("apple", "apply", "bat"). The node reached by "ap" represents the prefix "ap", shared
by two words.

Each node needs its children and a flag (or a count) for words ending there. Two common layouts:

- **Array of 26** child links (lowercase letters): $O(1)$ child lookup, but 26 slots per node even when most are empty.
- **Map** of children (`unordered_map<char, int>` or `map`): compact for large or sparse alphabets, slower per step.

Storing nodes in a `vector` and linking by **index** avoids `new`/`delete` and keeps memory together:

```cpp
struct Trie {
    std::vector<std::array<int, 26>> next;   // child indices, -1 if absent
    std::vector<int> endsHere;               // words ending at this node
    std::vector<int> passing;                // words whose path goes through this node

    Trie() { addNode(); }                    // node 0 is the root
    int addNode() {
        std::array<int, 26> empty;
        empty.fill(-1);
        next.push_back(empty);
        endsHere.push_back(0);
        passing.push_back(0);
        return next.size() - 1;
    }
    void insert(const std::string& w) {
        int u = 0;
        passing[u]++;
        for (char ch : w) {
            int c = ch - 'a';
            if (next[u][c] == -1) {
                int v = addNode();           // may reallocate `next`, so assign afterwards
                next[u][c] = v;
            }
            u = next[u][c];
            passing[u]++;
        }
        endsHere[u]++;
    }
};
```

(Note the two-step assignment: `next[u][c] = addNode();` could write into the old storage if `push_back` reallocates
the vector while the left side is being evaluated.)

## Operations

All of these walk one path, so they cost $O(L)$ for a string of length $L$, independent of how many words are stored:

- **insert(w)**: walk, creating missing nodes; mark the end.
- **search(w)**: walk; fail on a missing child; succeed if the final node has `endsHere > 0`.
- **startsWith(p)**: walk; succeed if every character's child exists.
- **countPrefix(p)**: walk to the node for `p`; the answer is its `passing` count (maintained during inserts).

## Cost and trade-offs

Memory is $O(\text{total characters} \times \text{alphabet})$ for the array layout. A hash set of words answers
"is w a word?" just as fast, but **not** prefix questions; storing every prefix in a hash map would cost
$O(\sum L^2)$ memory. A sorted vector with `lower_bound` also answers prefix queries in $O(L \log n)$. The trie wins when
there are many prefix queries or when you walk the trie while scanning other data (word search in a grid: extend the
path one letter at a time and stop as soon as no word continues it).

## Where tries show up

- autocomplete: walk to the prefix node, then list or rank the words below it;
- spell checking and word games;
- longest common prefix of a set of words: walk down while a node has exactly one child and isn't an end;
- IP routing tables (binary tries on address bits) and the XOR-maximisation trick on numbers' bits.

> [!question]- After inserting "car", "cart" and "cat", what is the passing count of the node for "ca"?
> 3: all three words go through it.

## Key takeaways

- A trie stores strings along root-to-node paths; shared prefixes share nodes.
- Children as an array of 26 (fast, memory-hungry) or a map (compact); nodes in a vector linked by index.
- insert, search, startsWith and countPrefix are $O(L)$, independent of the number of words.
- Keep counts at nodes (words passing, words ending) to answer counting questions directly.
- Use a trie for many prefix queries or for pruning searches letter by letter.
