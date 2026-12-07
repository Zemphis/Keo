---
id: shortest-window
version: 1
---

# Shortest valid window

"Longest window that stays valid" and "shortest window that becomes valid" use the same two pointers, but the loop is
turned around. This lesson covers the shortest kind, where the condition is a **requirement** the window must meet
("contains at least…"), and the counter trick that keeps the validity check $O(1)$.

## The shape of the problem

Requirement conditions are monotone in the useful direction: if a window meets the requirement, any larger window
containing it does too. So for each right end there is a **latest** left end that still works, and as the right end
moves right, that left end can only move right too. That is what lets both pointers move forward only.

## The loop

```python
best, l = float("inf"), 0
for r in range(n):
    add(r)                         # grow: include r
    while valid():                 # shrink while still valid,
        best = min(best, r - l + 1)   # recording each valid length
        remove(l)
        l += 1
# best == float("inf") means no window was ever valid
```

Compare it with the "longest" loop: there you shrink **while invalid** and record after the loop; here you shrink
**while valid** and record inside it. Recording inside matters, because the last valid window before the loop exits
is the shortest one for this right end.

> [!warning] Record before you remove
> If you remove `l` first and then record, you measure a window that may already be invalid, and you'll report a
> length that is one too small.

## Checking validity in O(1)

Say the window must contain at least `need[t]` of each type `t`. Checking every type after every step costs
$O(m)$ per step for $m$ types, $O(n \cdot m)$ in total. Instead, keep:

- `have[t]`: how much of type `t` the window holds now;
- `met`: how many types currently satisfy `have[t] >= need[t]`;
- `required`: how many types have `need[t] > 0`.

The window is valid exactly when `met == required`. Update `met` only when a type **crosses its threshold**:

```python
def add_amount(t: int, amount: int) -> None:
    global met
    before = have[t] >= need[t]
    have[t] += amount
    if not before and have[t] >= need[t] and need[t] > 0:
        met += 1


def remove_amount(t: int, amount: int) -> None:
    global met
    before = have[t] >= need[t]
    have[t] -= amount
    if before and have[t] < need[t] and need[t] > 0:
        met -= 1
```

Comparing "before" and "after" handles amounts larger than 1, where a single change can jump past the threshold. If
every item counts as one unit, it simplifies to `have[t] += 1` followed by `if have[t] == need[t]: met += 1`.

Types with `need[t] == 0` are satisfied from the start; leaving them out of `required` and `met` keeps the counter
honest.

## Cost

Each index is added once and removed at most once, and each update is $O(1)$, so the scan is $O(n)$ plus $O(m)$ to
set up the arrays. Using a list indexed by type (when types are small integers) is faster than a dict; use a
`dict` or `Counter` when keys are large or arbitrary.

> [!example] Letters
> "Shortest substring of `s` containing every letter of `pattern`, with multiplicity" is the same loop with
> `need[c]` counted from `pattern` and each character of `s` adding one unit.

> [!question]- Why can't the answer ever require moving l back to the left?
> Moving `l` left makes the window larger. For a fixed `r`, larger windows are never shorter, and the window at
> `l - 1` was already recorded (or was invalid) when `l` passed it.

## Key takeaways

- Shortest valid window: expand right; **while valid**, record the length, then shrink left.
- Requirement conditions stay valid when the window grows, so both pointers only move forward: $O(n)$.
- Track `met` (requirements satisfied) and update it only when a count crosses its threshold.
- With weighted amounts, compare satisfied-before vs satisfied-after instead of testing equality.
- Report "none" when the best length was never updated.
