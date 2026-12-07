def best_ad_revenue(offers: list[int]) -> int:
    n = len(offers)
    best = [0] * (n + 1)  # best[i] = top revenue using only the first i slots
    for i in range(1, n + 1):
        air = offers[i - 1] + (best[i - 3] if i >= 3 else 0)  # slots i-2 and i-1 stay empty
        best[i] = max(best[i - 1], air)
    return best[n]
