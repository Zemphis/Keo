def best_lineup(fee: list[int], draw: list[int], budget: int) -> int:
    best = [0] * (budget + 1)  # best[w] = max draw with total fees <= w
    for f, d in zip(fee, draw):
        for w in range(budget, f - 1, -1):  # downward: each act at most once
            if best[w - f] + d > best[w]:
                best[w] = best[w - f] + d
    return best[budget]
