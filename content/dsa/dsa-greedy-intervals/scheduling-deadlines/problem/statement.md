A print shop has a single printer and a list of print jobs, all available at time 0. Job `i` takes `durations[i]`
minutes and its customer will come to collect it at minute `deadlines[i]`. Jobs print one at a time, back to back,
starting at time 0, and every job must be printed.

A job's **delay** is how many minutes after its deadline it finishes printing, or 0 if it is ready in time. The shop
chooses the printing order to make the **largest delay** over all jobs as small as possible.

Return that smallest possible largest delay.

**Constraints**

- `1 <= durations.length == deadlines.length <= 10^5`
- `1 <= durations[i] <= 10^6`
- `0 <= deadlines[i] <= 10^9`

**Example 1**

Input: durations = [3, 2, 1], deadlines = [4, 2, 6]
Output: 1

Print job 1 (done at 2), then job 0 (done at 5, one minute late), then job 2 (done at 6). No order does better.

**Example 2**

Input: durations = [2, 2], deadlines = [10, 10]
Output: 0

**Example 3**

Input: durations = [5], deadlines = [1]
Output: 4
