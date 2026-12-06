A word game sorts words into **letter families**: two words belong to the same family when they use exactly the same set
of letters, regardless of how many times each letter appears or in what order. For example "loop", "pool", "polo" and
"plop" are one family (letters l, o, p), while "lip" and "pill" form another (letters i, l, p).

Return the families. List the families in the order in which their first word appears in `words`, and list the words in
each family in their original order (repeated words appear as many times as they occur).

**Constraints**

- `1 <= words.length <= 10^4`
- each word has 1 to 30 lowercase English letters

**Example 1**

Input: words = ["loop", "pool", "lip", "polo", "pill", "plop"]
Output: [["loop", "pool", "polo", "plop"], ["lip", "pill"]]

**Example 2**

Input: words = ["abc", "cab", "aabbcc"]
Output: [["abc", "cab", "aabbcc"]]

All three use exactly the letters a, b and c.

**Example 3**

Input: words = ["x", "y", "z"]
Output: [["x"], ["y"], ["z"]]
