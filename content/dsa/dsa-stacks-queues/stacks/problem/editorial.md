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

Forgetting to clear the redo stack on a new load (example 3 then returns 9). Using `int` for the total: $10^5$ loads
of $10^6$ kg is $10^{11}$.

```cpp
long long finalLoad(const vector<string>& commands) {
    vector<long long> done, undone;
    long long total = 0;
    for (const string& cmd : commands) {
        if (cmd == "undo") {
            if (done.empty()) continue;
            total -= done.back();
            undone.push_back(done.back());
            done.pop_back();
        } else if (cmd == "redo") {
            if (undone.empty()) continue;
            total += undone.back();
            done.push_back(undone.back());
            undone.pop_back();
        } else {
            long long x = stoll(cmd.substr(5));
            done.push_back(x);
            total += x;
            undone.clear();
        }
    }
    return total;
}
```
