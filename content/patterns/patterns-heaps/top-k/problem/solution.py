import heapq


def top_scorers(scores: list[int], k: int) -> list[int]:
    # A player ranks higher with a higher score, then a smaller index. Keyed by (score, -index), the
    # min-heap's top is the worst-ranked player kept: the one to evict.
    kept = []
    for i, s in enumerate(scores):
        heapq.heappush(kept, (s, -i))
        if len(kept) > k:
            heapq.heappop(kept)
    result = []
    while kept:  # pops from worst to best
        result.append(-heapq.heappop(kept)[1])
    return result[::-1]
