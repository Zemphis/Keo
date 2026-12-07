A field sensor logs how much its battery charge changed in each minute: `deltas[i]` is the change during minute `i`
(positive while the solar panel charges it, negative while it drains).

An engineer wants to know how often the battery gained **exactly** `target` units over a stretch of consecutive
minutes. Short stretches are too noisy to trust, so only stretches lasting **at least `min_len` minutes** count.

Return the number of windows `[l, r]` (consecutive minutes `l` through `r`, inclusive) such that `r - l + 1 >= min_len`
and `deltas[l] + deltas[l + 1] + ... + deltas[r] == target`.

**Constraints**

- `1 <= deltas.length <= 10^5`
- `-10^4 <= deltas[i] <= 10^4`
- `-10^9 <= target <= 10^9`
- `1 <= min_len <= deltas.length`

**Example 1**

Input: deltas = [3, -1, 2, 1, -2, 3], target = 3, min_len = 2
Output: 3

The windows are [2, 1] (minutes 2–3), [3, -1, 2, 1, -2] (minutes 0–4) and [-1, 2, 1, -2, 3] (minutes 1–5). The
single minutes [3] also sum to 3 but are shorter than 2 minutes.

**Example 2**

Input: deltas = [1, 1, 1, 1], target = 2, min_len = 1
Output: 3

Every pair of neighbouring minutes sums to 2.

**Example 3**

Input: deltas = [5, -5, 5], target = 0, min_len = 1
Output: 2

[5, -5] and [-5, 5] both have a net change of 0.
