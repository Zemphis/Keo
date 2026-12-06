A loading dock tracks the cargo put on a truck with a log of commands. `commands[i]` is one of:

- `"load X"`: put a crate weighing `X` kilograms on the truck.
- `"undo"`: take off the most recent load that is still on the truck. If nothing is on the truck, do nothing.
- `"redo"`: put back the most recently undone load. If there is nothing to redo, do nothing. A new `"load X"` clears
  the redo history: loads undone before it can no longer be redone.

Return the total weight on the truck after all commands.

**Constraints**

- `0 <= commands.length <= 10^5`
- each command is `"undo"`, `"redo"` or `"load X"` with `1 <= X <= 10^6`

**Example 1**

Input: commands = ["load 5", "load 3", "undo", "load 4"]
Output: 9

The 3 kg crate is taken off, then a 4 kg crate goes on: 5 + 4.

**Example 2**

Input: commands = ["load 10", "load 20", "undo", "undo", "redo"]
Output: 10

Both crates come off, and the redo puts back the most recently undone one, the 10 kg crate.

**Example 3**

Input: commands = ["load 7", "undo", "load 2", "redo"]
Output: 2

Loading the 2 kg crate cleared the redo history, so the 7 kg crate can't come back.
