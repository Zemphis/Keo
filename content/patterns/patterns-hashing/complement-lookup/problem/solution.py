from collections import defaultdict


def count_budget_pairs(prices: list[int], budget: int) -> int:
    seen = defaultdict(int)  # price -> dishes with that price so far
    pairs = 0
    for p in prices:
        pairs += seen.get(budget - p, 0)  # p pairs with each earlier partner
        seen[p] += 1  # record after looking up: no self-pairs
    return pairs
