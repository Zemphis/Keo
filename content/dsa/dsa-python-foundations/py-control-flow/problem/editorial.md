## Intuition

The task splits into two small jobs: decide whether one number is steady, then count the numbers that are. Putting the
first job in its own function keeps the main loop short.

## Algorithm

1. `is_steady(x)`: peel digits off the right with `% 10` and `// 10`. Reading right to left, a steady number's digits
   never **increase**, so remember the last digit seen and fail as soon as the next one (further left) is bigger.
2. Count the numbers for which `is_steady` is true: `sum(1 for x in nums if is_steady(x))`.

## Why it's correct

"Never goes down left to right" is the same as "never goes up right to left". Each pass of the loop compares one pair
of neighbouring digits, and every pair is compared once, so the function fails exactly when some digit is bigger than
the digit to its right. A single-digit number has no pairs, so it is steady.

## Complexity

- Time: $O(n \cdot d)$ where $d \le 10$ is the number of digits, so effectively $O(n)$.
- Space: $O(1)$.

## Common mistakes

Using `/` instead of `//`: `x / 10` is a float and the loop never reaches 0 cleanly. Comparing in the wrong direction
because the loop reads digits from the right. Converting to a string works too
(`all(a <= b for a, b in zip(s, s[1:]))`) and is fine in Python; the digit loop shows the arithmetic.

```python
def is_steady(x: int) -> bool:
    last = x % 10
    while x >= 10:
        x //= 10
        digit = x % 10
        if digit > last:
            return False
        last = digit
    return True


def count_steady(nums: list[int]) -> int:
    return sum(1 for x in nums if is_steady(x))
```
