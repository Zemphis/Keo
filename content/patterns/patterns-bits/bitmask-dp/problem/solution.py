def min_dispatch_cost(cost: list[list[int]]) -> int:
    n = len(cost)
    INF = float("inf")
    # dp[mask]: cheapest way to give the first popcount(mask) couriers exactly the routes in mask
    dp = [INF] * (1 << n)
    dp[0] = 0
    for mask in range(1 << n):
        if dp[mask] == INF:
            continue
        k = mask.bit_count()  # next courier to assign
        if k == n:
            continue
        row = cost[k]
        for j in range(n):
            if not mask >> j & 1:
                nxt = mask | 1 << j
                if dp[mask] + row[j] < dp[nxt]:
                    dp[nxt] = dp[mask] + row[j]
    return dp[(1 << n) - 1]
