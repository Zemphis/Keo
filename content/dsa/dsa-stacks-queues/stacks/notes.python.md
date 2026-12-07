---
id: stacks
version: 1
---

# Stacks

A stack is a pile: you add to the top and remove from the top, so the last thing in is the first thing out (**LIFO**).
That one rule matches a surprising number of problems: anything nested (brackets, function calls, HTML tags),
anything that must be undone in reverse order, and anything where the most recent unresolved item is the one that
matters.

## Stacks in Python

A plain `list` is the stack: `append` pushes, `pop()` pops and `stack[-1]` peeks, all $O(1)$ at the end of the
list. You can also look below the top or iterate, and `if stack:` tests for empty.

```python
stack = []
stack.append(3)
stack.append(7)
top = stack[-1]   # 7
stack.pop()       # removes (and returns) 7
```

> [!warning] Check before you pop
> `stack[-1]` or `stack.pop()` on an empty list raises `IndexError`. Test `if stack:` first; an unexpected empty
> stack is usually where a "malformed input" case is detected.

## Matching brackets

Every closing bracket must match the **most recent unmatched** opening bracket, which is exactly the top of a stack:

```python
PAIRS = {")": "(", "]": "[", "}": "{"}


def balanced(s: str) -> bool:
    stack = []
    for c in s:
        if c in "([{":
            stack.append(c)
        else:
            if not stack:                   # closer with nothing open
                return False
            if stack.pop() != PAIRS[c]:
                return False
    return not stack                        # nothing left open
```

The stack's size at any moment is the current nesting depth.

## Undo

An editor records each action on a stack. Undo pops the most recent action and reverses it; undoing again reverses the
one before. Reverse order is LIFO by definition. Supporting **redo** as well needs a little more thought about where
undone actions go and when they are no longer redoable.

## Evaluating expressions

In postfix notation (`3 4 + 2 *` means $(3 + 4) \times 2$), a stack evaluates any expression in one pass: push numbers;
on an operator, pop two values, apply it, push the result. The final stack holds the answer. Ordinary infix
expressions with precedence and parentheses can be evaluated with two stacks (values and operators), which is a
popular interview exercise.

```python
# 3 4 + 2 *
stack = []
# push 3, push 4; '+' pops 4 and 3, pushes 7; push 2; '*' pops 2 and 7, pushes 14
```

Pop order matters for `-` and `/`: the first value popped is the **right** operand.

## Monotonic stacks

For "for each element, find the next greater element", keep a stack of indices whose values are decreasing. When a new
value is larger than the value at the top, the top has found its next greater element: pop it and record the answer,
repeat, then push the new index.

```python
nxt = [-1] * n
stack = []   # holds indices
for i in range(n):
    while stack and a[stack[-1]] < a[i]:
        nxt[stack.pop()] = a[i]
    stack.append(i)
```

Each index is pushed and popped at most once, so this is $O(n)$ despite the inner loop.

> [!question]- What does the stack hold after reading "( [ ] (" ?
> `(` and `(`: the `[` was matched by `]` and popped.

## Key takeaways

- LIFO: push and pop at the top, $O(1)$; a `list` works as a stack (`append`, `pop()`, `[-1]`).
- Nesting and matching problems compare each closer with the top of the stack; leftovers mean unclosed openers.
- Undo is a stack of actions; postfix evaluation pushes numbers and pops two per operator (right operand first).
- A monotonic stack finds next greater/smaller elements in $O(n)$.
- Check `if stack:` before peeking or popping.
