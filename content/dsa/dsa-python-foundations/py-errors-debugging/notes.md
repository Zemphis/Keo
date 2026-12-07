---
id: py-errors-debugging
version: 1
---

# Running code and reading errors

Python has no separate compile step you run yourself, so most mistakes show up while the program runs, as an
exception with a **traceback**. Reading tracebacks quickly, and knowing which slips cause wrong answers or timeouts
rather than crashes, saves a lot of time in practice and in interviews.

## When errors appear

1. **Before anything runs.** Python first reads the whole file. A `SyntaxError` (a missing `:` or bracket) or an
   `IndentationError` stops it here, and no line of the program runs.
2. **When a line runs.** Everything else (a misspelt name, a bad index, adding a string to a number) is only noticed
   when that particular line executes. A bug on a path your test never takes stays hidden, so test the edge cases:
   empty input, one item, all equal.

## Reading a traceback

```text
Traceback (most recent call last):
  File "solution.py", line 9, in count_pairs
    total += lookup[x]
             ~~~~~~^^^
KeyError: 7
```

Read it **from the bottom up**:

- The last line says what went wrong: the exception type and a message (`KeyError: 7`: there's no key 7).
- The lines above show where, innermost call last: the file, the line number, the function, and the code on that
  line, with the failing part underlined.

Keo trims tracebacks to your own code, so every frame you see is a line you wrote.

## Common errors

| Error              | Usual cause                                                                               |
| ------------------ | ----------------------------------------------------------------------------------------- |
| `SyntaxError`      | Missing `:` after `if`/`for`/`def`, unclosed bracket or quote                             |
| `IndentationError` | A block not indented, or tabs and spaces mixed                                            |
| `NameError`        | A misspelt name, or using a variable before assigning it                                  |
| `TypeError`        | Wrong types together (`"3" + 4`), calling with the wrong arguments, indexing with a float |
| `IndexError`       | `nums[len(nums)]`, or any index past the end; also `pop()` from an empty list             |
| `KeyError`         | `d[key]` for a key that isn't there                                                       |
| `AttributeError`   | `None.append(...)`: often a function that returned None (like `list.sort()`)              |
| `RecursionError`   | Recursion too deep: a missing base case, or a very deep but correct recursion             |

## Wrong answers, crashes and timeouts

A **crash** gives you a traceback and a line. A **wrong answer** gives you nothing to go on but the failing test, and
the usual suspects are:

- `/` where `//` was meant (a float sneaks in, or `int()` truncates later).
- An off-by-one in `range`: `range(n)` stops at `n - 1`; `range(1, n)` skips 0.
- Changing a list while looping over it, which skips items. Loop over a copy (`for x in nums[:]`) or build a new list.
- Sharing one mutable object by accident (`[[0] * m] * n`, a mutable default argument).

A **timeout** means the algorithm is too slow. Python runs roughly 10 to 50 times slower than C++, so an O(n²) loop
that squeaks by in C++ for n = 10⁵ has no chance here. Watch for:

- Hidden O(n) inside a loop: `x in some_list`, `list.pop(0)`, `list.insert(0, x)`, slicing, `string += piece`.
- Deep recursion, which is slow in Python and has a depth limit. Prefer an explicit stack or an iterative DP.

## Debugging

- Add `print(...)` calls: Keo shows what each test printed next to its result.
- Shrink the failing input to the smallest one that still fails, and work it by hand.
- Check the edge cases first: empty input, a single item, duplicates, the largest values.
