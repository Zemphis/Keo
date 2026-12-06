---
id: scheduling-deadlines
version: 1
---

# Scheduling with deadlines

A single machine (or person) must do a list of jobs one after another. Each job takes some time and has a deadline. In
what order should they run? The answer depends entirely on what you are trying to optimise, and this is a good place to
see a greedy rule justified by an exchange argument.

## Setting

Job `i` has a duration `d[i]` and a deadline `D[i]`. Jobs run back to back starting at time 0, so a job's finish time is
the sum of the durations up to and including it. Its **lateness** is how far past its deadline it finishes:

$$\text{lateness}_i = \max(0,\ \text{finish}_i - D_i).$$

## Goal: minimise the maximum lateness

If the worst-off job matters (no job should be very late), sort by deadline: **earliest deadline first** (EDF).

```cpp
long long maxLateness(std::vector<std::pair<int, int>> jobs) {   // {duration, deadline}
    std::sort(jobs.begin(), jobs.end(),
              [](auto& a, auto& b) { return a.second < b.second; });
    long long t = 0, worst = 0;
    for (auto& [dur, dl] : jobs) {
        t += dur;
        worst = std::max(worst, t - dl);
    }
    return worst;
}
```

Surprisingly, the durations don't affect the order at all.

## Why earliest deadline first works

**Exchange argument.** Take any order. If two **adjacent** jobs `a` then `b` have `D[a] > D[b]` (out of deadline order),
swap them:

- Every other job finishes at the same time as before (the pair occupies the same block of time).
- After the swap, `b` finishes earlier than before, so its lateness can only drop.
- `a` now finishes at the time `b` used to finish. But `D[a] > D[b]`, so `a`'s new lateness is at most `b`'s old
  lateness.

So the maximum lateness never increases. Repeating such swaps (like bubble sort) reaches deadline order without ever
getting worse, so deadline order is optimal.

## Different goals, different rules

Change the objective and the greedy changes too, which is why you must read what is being minimised:

| Objective                                                              | Greedy rule                                                           | Note                          |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------- |
| Minimise the maximum lateness                                          | earliest deadline first                                               | proved above                  |
| Minimise the **average** (total) completion time                       | **shortest job first**                                                | short jobs delay fewer others |
| Minimise the number of late jobs                                       | EDF, but drop the longest job so far whenever the current one is late | uses a max-heap               |
| Maximise total profit of jobs done by their deadlines (unit-time jobs) | most profitable first, into the latest free slot                      |                               |

For total completion time, a job's duration is added to the finish time of every job after it, so putting short jobs
first minimises the sum, the opposite consideration from deadlines.

> [!warning] Check the objective with a tiny example
> Jobs (duration 10, deadline 10) and (duration 1, deadline 11): EDF runs the long job first, with max lateness 0.
> Shortest-first would give the long job lateness 1. Same jobs, different "best" order, depending on the goal.

> [!question]- Jobs (duration 3, deadline 4), (2, 2), (1, 6). What is the minimum maximum lateness?
> Run by deadline: (2, 2) finishes at 2, (3, 4) at 5 (late by 1), (1, 6) at 6. The answer is 1.

## Key takeaways

- Lateness is `max(0, finish - deadline)`; jobs run back to back from time 0.
- Minimise the maximum lateness: sort by deadline (EDF); durations don't change the order.
- Exchange argument: swapping adjacent out-of-order jobs never increases the maximum lateness.
- Minimise total completion time: shortest job first. The objective decides the rule.
- $O(n \log n)$ for sorting; use `long long` for accumulated time.
