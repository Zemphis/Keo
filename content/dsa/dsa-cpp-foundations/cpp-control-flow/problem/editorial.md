## Intuition

The task splits into two small jobs: find a number's digit sum, then count the tickets whose sum passes the test. Putting the
first job in its own function keeps the main loop short and readable.

## Algorithm

1. `digitSum(x)`: while `x > 0`, add `x % 10` (the last digit) and divide `x` by 10 (dropping that digit).
2. Loop over the tickets; count each one with `digitSum(t) % k == 0`.

## Why it's correct

Each pass of the `while` loop adds exactly one digit and removes it, so after the loop every digit has been added once. For
`x = 0` the loop doesn't run and the sum is 0, which is divisible by every `k`, so ticket 0 is always lucky.

## Complexity

- Time: $O(n \cdot d)$ where $d \le 10$ is the number of digits, so effectively $O(n)$.
- Space: $O(1)$.

## Common mistakes

Forgetting that ticket 0 has digit sum 0. Writing `if (digitSum(t) % k = 0)` (assignment instead of comparison). Converting each
number to a string works too, but the `% 10` loop is simpler and faster.

```cpp
int digitSum(int x) {
    int sum = 0;
    while (x > 0) {
        sum += x % 10;
        x /= 10;
    }
    return sum;
}

int countLucky(const vector<int>& tickets, int k) {
    int lucky = 0;
    for (int t : tickets)
        if (digitSum(t) % k == 0) lucky++;
    return lucky;
}
```
