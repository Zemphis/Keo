A radio telescope records a signal as a string of lowercase letters. Astronomers look for recurring patterns, and as a
first step they want to know how many **different** fragments of length exactly `k` the signal contains (a fragment is a
contiguous substring).

Return the number of distinct substrings of `signal` of length `k`. If `k` is longer than the signal, return 0.

**Constraints**

- `1 <= signal.length <= 10^5`
- `1 <= k <= 10^5`
- `signal` contains only lowercase English letters

**Example 1**

Input: signal = "banana", k = 3
Output: 3

The fragments are "ban", "ana", "nan" and "ana" again: three different ones.

**Example 2**

Input: signal = "aaaa", k = 2
Output: 1

**Example 3**

Input: signal = "abc", k = 4
Output: 0
