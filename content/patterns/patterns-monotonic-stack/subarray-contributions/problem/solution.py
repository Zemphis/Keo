def sum_of_maxima(a: list[int]) -> int:
    # Sum over all subarrays of their maximum.
    n = len(a)
    prev_greater = [-1] * n
    next_greater_eq = [n] * n
    stack = []
    for i in range(n):  # previous strictly greater
        while stack and a[stack[-1]] <= a[i]:
            stack.pop()
        prev_greater[i] = stack[-1] if stack else -1
        stack.append(i)
    stack = []
    for i in range(n - 1, -1, -1):  # next greater or equal (ties go to the leftmost copy)
        while stack and a[stack[-1]] < a[i]:
            stack.pop()
        next_greater_eq[i] = stack[-1] if stack else n
        stack.append(i)
    return sum(a[i] * (i - prev_greater[i]) * (next_greater_eq[i] - i) for i in range(n))


def total_volatility(prices: list[int]) -> int:
    # sum of minima = -(sum of maxima of the negated prices)
    return sum_of_maxima(prices) + sum_of_maxima([-p for p in prices])
