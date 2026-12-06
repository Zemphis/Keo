A search box suggests completions from a list of past searches, `words` (the same word may appear several times). For
each string in `queries`, the box needs to show how many past searches **start with** that string.

Return, for each query in order, the number of entries of `words` that have the query as a prefix (a word counts as a
prefix of itself).

**Constraints**

- `1 <= words.length, queries.length <= 2 * 10^4`
- every word and query is 1 to 50 lowercase English letters
- the total length of all words is at most $2 \times 10^5$

**Example 1**

Input: words = ["apple", "apply", "ape", "bat"], queries = ["ap", "app", "b", "c"]
Output: [3, 2, 1, 0]

"ap" starts apple, apply and ape; "app" starts apple and apply; "b" starts bat; nothing starts with "c".

**Example 2**

Input: words = ["go", "go", "gone"], queries = ["go", "gon"]
Output: [3, 1]

Repeated searches count every time.

**Example 3**

Input: words = ["tree"], queries = ["treehouse", "tree"]
Output: [0, 1]

A query longer than every word can't be a prefix of any of them.
