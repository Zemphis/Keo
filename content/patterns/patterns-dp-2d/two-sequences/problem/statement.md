Two friends each bring a playlist, written as a string where every letter is a song: `first` and `second`. A DJ merges them
into one long playlist by repeatedly taking the next song from either friend, keeping each friend's songs in their original
order.

Given the final playlist `merged`, return the number of different ways the DJ could have produced it, modulo $10^9 + 7$. Two
ways are different if some position of `merged` came from a different friend. If `merged` can't be produced, return 0.

**Constraints**

- `0 <= first.length, second.length <= 1000`
- `0 <= merged.length <= 2000`
- All strings contain lowercase letters only.

**Example 1**

Input: first = "ab", second = "ca", merged = "acab"
Output: 1

The first song must be first's 'a' (second starts with 'c'), then second's 'c', second's 'a' and first's 'b'.

**Example 2**

Input: first = "aa", second = "a", merged = "aaa"
Output: 3

Any one of the three positions can be second's song.

**Example 3**

Input: first = "ab", second = "cd", merged = "abdc"
Output: 0

second's songs would have to appear as "cd", not "dc".
