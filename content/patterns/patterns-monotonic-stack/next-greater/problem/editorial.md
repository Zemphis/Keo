## Intuition

Scanning east from every building is $O(n^2)$. Instead, walk from west to east keeping the buildings that haven't yet seen
a shorter building. Their heights must **increase** from bottom to top of the stack (a shorter later building would already
have answered a taller earlier one). Each new building answers every waiting building taller than it.

## Algorithm

For each building `i`:

1. While the top of the stack is strictly taller than `heights[i]`, record `heights[i]` as its answer and pop it.
2. Push `i`.

Buildings still on the stack at the end keep `-1`.

## Why it's correct

When building `j` is popped by building `i`, every building between them is at least as tall as `j`: a strictly shorter
one would have popped `j` earlier. So `i` is the first strictly shorter building east of `j`. A building that is never
popped has no strictly shorter building to its east.

## Complexity

- Time: $O(n)$: each index is pushed and popped at most once.
- Space: $O(n)$.

## Common mistakes

Popping with `>=`, which treats equal heights as shorter (example 3 would give [5, 4, -1]). Recording the index instead of
the height. Scanning with nested loops, which is too slow for $10^5$ buildings when heights rise steadily.

```cpp
vector<int> nextShorter(const vector<int>& heights) {
    int n = heights.size();
    vector<int> answer(n, -1);
    vector<int> waiting;
    for (int i = 0; i < n; i++) {
        while (!waiting.empty() && heights[waiting.back()] > heights[i]) {
            answer[waiting.back()] = heights[i];
            waiting.pop_back();
        }
        waiting.push_back(i);
    }
    return answer;
}
```
