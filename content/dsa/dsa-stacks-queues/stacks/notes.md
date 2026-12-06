---
id: stacks
version: 1
---

# Stacks

A stack is a pile: you add to the top and remove from the top, so the last thing in is the first thing out (**LIFO**).
That one rule matches a surprising number of problems: anything nested (brackets, function calls, HTML tags),
anything that must be undone in reverse order, and anything where the most recent unresolved item is the one that
matters.

## Stacks in C++

`std::stack<T>` offers `push`, `pop`, `top`, `empty` and `size`, all $O(1)$. A `std::vector<T>` used with
`push_back`, `pop_back` and `back` works just as well and also lets you look below the top or iterate, which is why
many solutions use a vector.

```cpp
std::vector<int> st;
st.push_back(3);
st.push_back(7);
int t = st.back();   // 7
st.pop_back();       // removes 7
```

> [!warning] Check before you pop
> `top()`/`back()` and `pop()`/`pop_back()` on an empty stack are undefined behaviour. Always test `empty()` first;
> an unexpected empty stack is usually where a "malformed input" case is detected.

## Matching brackets

Every closing bracket must match the **most recent unmatched** opening bracket, which is exactly the top of a stack:

```cpp
bool balanced(const std::string& s) {
    std::vector<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push_back(c);
        else {
            if (st.empty()) return false;              // closer with nothing open
            char open = st.back(); st.pop_back();
            if ((c == ')' && open != '(') || (c == ']' && open != '[') || (c == '}' && open != '{'))
                return false;
        }
    }
    return st.empty();                                 // nothing left open
}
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

```cpp
// 3 4 + 2 *
std::vector<long long> st;
// push 3, push 4; '+' pops 4 and 3, pushes 7; push 2; '*' pops 2 and 7, pushes 14
```

Pop order matters for `-` and `/`: the first value popped is the **right** operand.

## Monotonic stacks

For "for each element, find the next greater element", keep a stack of indices whose values are decreasing. When a new
value is larger than the value at the top, the top has found its next greater element: pop it and record the answer,
repeat, then push the new index.

```cpp
std::vector<int> next(n, -1), st;   // st holds indices
for (int i = 0; i < n; i++) {
    while (!st.empty() && a[st.back()] < a[i]) {
        next[st.back()] = a[i];
        st.pop_back();
    }
    st.push_back(i);
}
```

Each index is pushed and popped at most once, so this is $O(n)$ despite the inner loop.

> [!question]- What does the stack hold after reading "( [ ] (" ?
> `(` and `(`: the `[` was matched by `]` and popped.

## Key takeaways

- LIFO: push and pop at the top, $O(1)$; a `vector` works as a stack.
- Nesting and matching problems compare each closer with the top of the stack; leftovers mean unclosed openers.
- Undo is a stack of actions; postfix evaluation pushes numbers and pops two per operator (right operand first).
- A monotonic stack finds next greater/smaller elements in $O(n)$.
- Never call `top`/`pop` on an empty stack.
