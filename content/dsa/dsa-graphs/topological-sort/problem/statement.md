A degree has `n` courses, numbered `0` to `n - 1`. Each entry `prereqs[i] = [a, b]` means course `a` must be completed
in an **earlier** semester than course `b`. A student can take any number of courses in the same semester, as long as
all of each course's prerequisites were completed in earlier semesters.

Return the minimum number of semesters needed to complete all `n` courses, or `-1` if it is impossible because the
prerequisites contain a cycle.

**Constraints**

- `1 <= n <= 10^5`
- `0 <= prereqs.length <= 2 * 10^5`
- `prereqs[i].length == 2`, `0 <= a, b < n` (a course may even list itself, which makes it impossible)

**Example 1**

Input: n = 4, prereqs = [[0, 1], [0, 2], [1, 3], [2, 3]]
Output: 3

Semester 1: course 0. Semester 2: courses 1 and 2. Semester 3: course 3.

**Example 2**

Input: n = 3, prereqs = []
Output: 1

All three courses fit in one semester.

**Example 3**

Input: n = 2, prereqs = [[0, 1], [1, 0]]
Output: -1

Each course requires the other.
