Preparing a rocket launch involves `n` tasks, numbered `0` to `n - 1`; task `i` takes `durations[i]` hours. Each entry
`deps[i] = [a, b]` means task `b` can only start after task `a` has finished. There are enough crews to work on any number
of tasks at the same time, so a task starts the moment all of its prerequisites are finished (tasks with no prerequisites
start at hour 0).

Return the hour at which the last task finishes, or `-1` if the dependencies are circular and the launch can never be
prepared.

**Constraints**

- `1 <= n <= 10^5`
- `1 <= durations[i] <= 10^9`
- `0 <= deps.length <= 2 * 10^5`, `deps[i].length == 2`, `0 <= a, b < n`

**Example 1**

Input: durations = [3, 2, 4, 1], deps = [[0, 1], [0, 2], [1, 3], [2, 3]]
Output: 8

Task 0 runs 0–3; tasks 1 and 2 start at 3 and finish at 5 and 7; task 3 waits for both and runs 7–8.

**Example 2**

Input: durations = [5, 7], deps = []
Output: 7

The two tasks run in parallel.

**Example 3**

Input: durations = [1, 1], deps = [[0, 1], [1, 0]]
Output: -1
