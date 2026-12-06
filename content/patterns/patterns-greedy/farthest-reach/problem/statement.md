A frog crosses a river on a line of stones numbered `0` to `n - 1`. From stone `i` it can hop forward to any stone between
`i + 1` and `i + spring[i]` (inclusive, and not past the last stone); a stone with `spring[i] = 0` is a dead end.

The frog starts on stone `0`. Return the fewest hops it needs to reach stone `n - 1`, or `-1` if it can't.

**Constraints**

- `1 <= spring.length <= 10^5`
- `0 <= spring[i] <= 10^5`

**Example 1**

Input: spring = [3, 1, 2, 0, 1, 2]
Output: 3

0 → 2 → 4 → 5. No two hops reach stone 5: one hop lands at most on stone 3, and from stones 1 to 3 the farthest is stone 4.

**Example 2**

Input: spring = [1, 0, 2]
Output: -1

**Example 3**

Input: spring = [0]
Output: 0

The frog is already on the last stone.
