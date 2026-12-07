## Intuition

Undo reverses the most recent load still on the truck, and redo restores the most recently undone one. "Most recent"
twice over means two stacks:

- `done`: loads currently on the truck, newest on top;
- `undone`: loads taken off by undo, most recently undone on top.

## Algorithm

- `load X`: push `X` onto `done`, add it to the total, and **clear** `undone`.
- `undo`: if `done` isn't empty, move its top to `undone` and subtract it.
- `redo`: if `undone` isn't empty, move its top back to `done` and add it.

## Why it's correct

Undo and redo move loads between the two stacks in LIFO order, which is exactly the order the rules describe: a
sequence of undos removes the newest loads first, and a sequence of redos restores them oldest-removed-last. Clearing
`undone` on every new load implements "a new load ends the redo history". The total is updated with each move, so it
always equals the sum of `done`.

## Complexity

- Time: $O(n)$ amortized. Each command is $O(1)$ except clearing, and each load can be cleared at most once after being
  pushed.
- Space: $O(n)$.

## Common mistakes

Forgetting to clear the redo stack on a new load (example 3 then returns 9).

```python
def final_load(commands: list[str]) -> int:
    done, undone = [], []  # loads in effect; loads that can be redone
    total = 0
    for cmd in commands:
        if cmd == "undo":
            if done:
                x = done.pop()
                total -= x
                undone.append(x)
        elif cmd == "redo":
            if undone:
                x = undone.pop()
                total += x
                done.append(x)
        else:  # "load X"
            x = int(cmd[5:])
            done.append(x)
            total += x
            undone.clear()  # a new action ends the redo history
    return total
```
