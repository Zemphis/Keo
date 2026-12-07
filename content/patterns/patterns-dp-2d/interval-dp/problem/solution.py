def min_merge_cost(piles: list[int]) -> int:
    n = len(piles)
    pre = [0] * (n + 1)  # pre[i] = total weight of piles[:i]
    for i, p in enumerate(piles):
        pre[i + 1] = pre[i] + p
    # cost[l][r]: cheapest way to merge piles l..r into a single pile
    cost = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for l in range(n - length + 1):
            r = l + length - 1
            row = cost[l]
            # The last merge joins l..k with k+1..r.
            best = min(row[k] + cost[k + 1][r] for k in range(l, r))
            row[r] = best + pre[r + 1] - pre[l]
    return cost[0][n - 1]
