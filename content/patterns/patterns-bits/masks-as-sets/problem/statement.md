A word game pairs up players' names, and a pair is **fresh** when the two names have no letter in common. Given the list of
names, count the fresh pairs `(i, j)` with `i < j`. Two names that are equal strings are still different players.

**Constraints**

- `1 <= names.length <= 2000`
- `1 <= names[i].length <= 20`
- Names contain lowercase letters only.

**Example 1**

Input: names = ["cat", "dog", "bird", "fish"]
Output: 4

"cat" is fresh with all three others, and "dog" with "fish". "dog" and "bird" share a 'd'; "bird" and "fish" share an 'i'.

**Example 2**

Input: names = ["ab", "ba", "abc"]
Output: 0

**Example 3**

Input: names = ["x"]
Output: 0
