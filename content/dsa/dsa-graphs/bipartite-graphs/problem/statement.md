A food bank has `n` volunteers, numbered `0` to `n - 1`, and runs two shifts: morning and evening. Some pairs of
volunteers don't work well together; each entry `conflicts[i] = [a, b]` says volunteers `a` and `b` must be on
**different** shifts. Every volunteer works exactly one shift, and a shift may be empty.

Return `true` if the volunteers can be assigned to the two shifts so that every conflicting pair is split, and `false`
otherwise.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= conflicts.length <= 2 * 10^5`
- `conflicts[i].length == 2`, `0 <= a, b < n`, `a != b`
- the same pair may appear more than once

**Example 1**

Input: n = 4, conflicts = [[0, 1], [1, 2], [2, 3]]
Output: true

Volunteers 0 and 2 take the morning, 1 and 3 the evening.

**Example 2**

Input: n = 3, conflicts = [[0, 1], [1, 2], [2, 0]]
Output: false

Each of the three is in conflict with both others, but there are only two shifts.

**Example 3**

Input: n = 5, conflicts = []
Output: true
