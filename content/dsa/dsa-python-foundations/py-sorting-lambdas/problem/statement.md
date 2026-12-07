An obstacle race records each runner's `names[i]`, running time `times[i]` in seconds, and number of missed
obstacles `penalties[i]`. Every missed obstacle adds **20 seconds**.

Rank the runners:

1. Lower total time (running time plus penalty seconds) first.
2. On equal total time, fewer penalties first: a clean run beats a fast run with misses.
3. If still tied, by name in alphabetical order.

Return the names in ranked order. Names are unique.

**Constraints**

- `0 <= n <= 10^4`, where `n = len(names) == len(times) == len(penalties)`
- `1 <= times[i] <= 10^6`
- `0 <= penalties[i] <= 50`
- Names are 1 to 10 lowercase English letters.

**Example 1**

Input: names = ["kai", "ana", "lee"], times = [300, 280, 260], penalties = [0, 1, 2]
Output: ["kai", "ana", "lee"]

All three total 300 seconds (300, 280 + 20 and 260 + 40), so fewer penalties decide.

**Example 2**

Input: names = ["zoe", "max"], times = [100, 100], penalties = [0, 0]
Output: ["max", "zoe"]

A full tie is broken by name.

**Example 3**

Input: names = [], times = [], penalties = []
Output: []
