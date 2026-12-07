import heapq


def podium_totals(scores: list[int], k: int) -> list[int]:
    top = []  # min-heap holding the current top k
    total = 0
    result = []
    for s in scores:
        heapq.heappush(top, s)
        total += s
        if len(top) > k:  # evict the smallest of the k + 1
            total -= heapq.heappop(top)
        result.append(total)
    return result
