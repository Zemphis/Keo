---
id: greedy-pattern
version: 1
---

# Recognising greedy problems

A greedy algorithm makes one locally best choice at each step and never revisits it. When it works, it's usually the
shortest and fastest solution; when it doesn't, it gives confidently wrong answers. In an interview the skill is less about
knowing greedy algorithms and more about **deciding quickly whether greedy is safe**.

## Cues

- After **sorting** by the right key, the answer looks obvious ("handle the earliest deadline first", "pair the smallest with
  the smallest that fits").
- "Minimum number of" jumps, stations, arrows or rooms, where each step extends a **reach** or fills a **capacity**.
- The choice at each step can be argued to be **safe**: some optimal solution makes the same choice.
- Constraints around $10^5$ or more with no obvious DP state small enough, a hint that an $O(n \log n)$ idea exists.

## Gaining confidence fast

1. **Hunt for a counterexample** on 2 to 4 items. Try inputs where the greedy rule's "best looking" item blocks two others.
   If you find one, greedy is out; usually DP is in.
2. **Sketch an exchange argument**: take any optimal solution that differs from greedy's first choice and show you can swap
   greedy's choice in without making it worse. If that swap is easy to describe, greedy is very likely right.
3. **Check the sort key.** Many greedy bugs are the right idea with the wrong key (start time instead of end time, value
   instead of value per weight).

## When greedy fails

| Problem                 | Tempting greedy               | Why it breaks                    | Use instead      |
| ----------------------- | ----------------------------- | -------------------------------- | ---------------- |
| Coins {1, 3, 4}, make 6 | Largest coin first: 4 + 1 + 1 | 3 + 3 uses two coins             | DP over amounts  |
| 0/1 knapsack            | Best value per weight first   | Fractions aren't allowed         | DP over capacity |
| Non-adjacent max sum    | Take the largest value        | Blocks two neighbours worth more | Take-or-skip DP  |

## Greedy with a heap

Some greedy algorithms can't decide immediately but can **change their mind cheaply**: walk through the items in one order
(time, position, deadline) and keep the choices made so far in a heap. When a constraint is violated, drop the worst choice
kept so far (the longest task, the smallest gain). When you need fuel, take the best option seen so far. The heap makes "the
best or worst so far" an $O(\log n)$ question.

## Structure of a greedy solution

```cpp
std::sort(items.begin(), items.end(), byKey);   // the right order is usually the whole idea
for (const Item& it : items) {
    if (canTake(it)) take(it);                   // locally safe choice, never undone
}
```

> [!question]- Coins {1, 5, 10, 25}: does "largest coin first" always minimise the number of coins?
> Yes for this system, but not for arbitrary coin sets, which is why coin change is a DP problem in general.

## Key takeaways

- Greedy fits when a locally best choice is provably safe, usually after sorting by the right key.
- Try to break it with a tiny counterexample first; if one exists, switch to DP.
- An exchange argument (swap greedy's choice into an optimal solution) is the quick proof.
- A heap lets greedy keep the best or worst choice so far and revise it cheaply.
