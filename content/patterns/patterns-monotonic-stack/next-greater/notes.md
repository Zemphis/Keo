---
id: next-greater
version: 1
---

# Next greater element

For every position, find the first element to its right that is larger (or smaller). The brute force scans right from
each position, $O(n^2)$. The monotonic stack does it in one left-to-right pass by keeping the elements that are still
**waiting** for their answer.

## The waiting-room idea

Walk left to right. Keep a stack of indices that haven't found their next greater element yet. Their values are
**decreasing** from bottom to top: if a later element were larger than an earlier waiting one, it would already have
answered it.

When a new value arrives, it answers every waiting element smaller than it, starting from the top:

```cpp
std::vector<int> answer(n, -1);
std::vector<int> waiting;                       // indices, values decreasing upward
for (int i = 0; i < n; i++) {
    while (!waiting.empty() && a[waiting.back()] < a[i]) {
        answer[waiting.back()] = a[i];          // or i, or i - waiting.back(), as asked
        waiting.pop_back();
    }
    waiting.push_back(i);
}
// whatever is still waiting has no greater element to its right: answer stays -1
```

Trace on `[4, 6, 2, 5]`: 4 waits; 6 answers 4, then waits; 2 waits on top of 6; 5 answers 2 (not 6, which is larger), then
waits. Final answers: 6, -1, 5, -1.

## What to record

The same loop answers different questions depending on what you store when an index is popped:

| Question                              | Record for popped index `j` |
| ------------------------------------- | --------------------------- |
| next greater **value**                | `a[i]`                      |
| its **position**                      | `i`                         |
| **how far** (days until a warmer day) | `i - j`                     |

## Flipping the direction

- **Next smaller**: keep values **increasing** upward and pop while `a[top] > a[i]`.
- **Strictly** vs not: "greater" pops with `<`; "greater or equal" pops with `<=`. Read the wording: "a strictly cooler day"
  versus "at least as cool".
- **Previous** greater/smaller: scan left to right but read the answer from the top **after** popping, or scan right to left
  with the same code as "next".

## Cost

Each index is pushed once and popped at most once: $O(n)$ time, $O(n)$ space for the stack in the worst case (a strictly
decreasing array, where nothing gets answered until the end).

> [!question]- What does [5, 5, 4] give for "next strictly smaller value"?
> [4, 4, -1]: the 5s are both answered by 4, which nothing smaller follows.

## Key takeaways

- The stack holds indices still waiting for an answer; their values are monotonic.
- Each new element answers all waiting elements it beats, from the top down.
- Record the value, the index or the distance, depending on the question.
- Flip the comparison for "smaller", and choose strict or non-strict from the wording.
- $O(n)$ time: every index is pushed and popped once.
