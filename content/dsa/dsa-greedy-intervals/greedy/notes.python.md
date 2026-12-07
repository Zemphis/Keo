---
id: greedy
version: 1
---

# Greedy algorithms

A greedy algorithm builds a solution one step at a time, always taking the choice that looks best right now, and never
reconsidering. When it works, it is usually the simplest and fastest solution available. The catch: it often doesn't
work, and a greedy that is wrong on one input is wrong. The real skill is telling the two cases apart.

## The greedy choice property

Greedy works when a locally best choice is always part of **some** optimal solution, and after making it, what remains
is a smaller instance of the same problem. Then you can commit to the choice and repeat.

## When greedy fails

Making change with the fewest coins: always take the largest coin that fits.

- Coins {25, 10, 5, 1}, amount 30: greedy gives 25 + 5, two coins. Optimal.
- Coins {1, 3, 4}, amount 6: greedy gives 4 + 1 + 1, three coins. But 3 + 3 uses two.

Same rule, different coin system, wrong answer. That's why you must justify a greedy, and why a quick search for a small
counterexample is the first thing to try. If you find one, the problem probably needs dynamic programming.

## Worked example: activity selection

Given meetings with start and end times, choose the **largest number** of non-overlapping meetings for one room.

Candidate rules:

| Rule                   | Counterexample                                         |
| ---------------------- | ------------------------------------------------------ |
| Earliest start first   | one long meeting starting first blocks many short ones |
| Shortest first         | a short meeting overlapping two long, compatible ones  |
| Fewest conflicts first | exists, though harder to find                          |
| **Earliest end first** | none: this one is correct                              |

```python
def max_meetings(m: list[tuple[int, int]]) -> int:     # (start, end), end exclusive
    count, free_at = 0, float("-inf")
    for s, e in sorted(m, key=lambda x: x[1]):          # earliest end first
        if s >= free_at:                                 # fits: take it
            count += 1
            free_at = e
    return count
```

Sorting dominates: $O(n \log n)$.

## Two ways to argue a greedy is right

You don't need formal proofs in an interview, but you should be able to give one of these in a few sentences.

**Greedy stays ahead.** Compare the greedy solution with any other solution step by step and show greedy is never
behind. For activity selection: after picking $k$ meetings, greedy's $k$-th meeting ends no later than the $k$-th
meeting of any other valid schedule (by induction: it chose the earliest end among meetings compatible with an
even-earlier-ending prefix). So whenever the other schedule can fit another meeting, greedy can too; it ends up with at
least as many.

**Exchange argument.** Take an optimal solution that differs from greedy's. Swap one of its choices for the greedy
choice and show the result is still valid and no worse. Repeating the swap turns the optimal solution into greedy's
without losing anything, so greedy is optimal. For activity selection: replace the optimal schedule's first meeting
with the meeting that ends earliest overall; it ends no later, so it can't conflict with the rest.

> [!tip] A quick routine
>
> 1. State the greedy rule precisely. 2. Try to break it on tiny inputs (2–4 items). 3. If it survives, sketch a
>    stays-ahead or exchange argument. 4. If it breaks, think about DP.

## Typical greedy problems

- interval scheduling and covering, meeting rooms;
- scheduling with deadlines (sort by deadline);
- Huffman coding, merging piles cheaply (always merge the two smallest);
- Dijkstra and minimum spanning trees (greedy on graphs);
- jump games and gas stations (track the farthest reach).

> [!question]- Coins {1, 5, 6, 9} and amount 11: what does greedy return, and what is optimal?
> Greedy takes 9 + 1 + 1 (three coins); the optimal is 5 + 6 (two coins).

## Key takeaways

- Greedy commits to the locally best choice and never revisits it; it is correct only when that choice is always part
  of some optimal solution.
- Always try small counterexamples first; coin change with {1, 3, 4} is the classic failure.
- Activity selection: sort by end time and take every meeting that fits.
- Justify a greedy with "greedy stays ahead" or an exchange argument.
- When greedy fails, dynamic programming is the usual next tool.
