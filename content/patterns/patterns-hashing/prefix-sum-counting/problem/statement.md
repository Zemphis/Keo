A necklace is a string of beads, each `'a'`, `'b'` or `'c'` (three colours). A jeweller wants to cut out a contiguous
piece in which the three colours appear **equally often** (an empty piece doesn't count).

Return the length of the longest such piece, or `0` if there is none.

**Constraints**

- `1 <= beads.length <= 10^5`
- `beads` contains only `'a'`, `'b'` and `'c'`

**Example 1**

Input: beads = "abacbc"
Output: 6

The whole necklace has two beads of each colour.

**Example 2**

Input: beads = "aaabc"
Output: 3

"abc" at the end is balanced; no longer piece is.

**Example 3**

Input: beads = "ab"
Output: 0

There is no 'c', so no non-empty piece can be balanced.
