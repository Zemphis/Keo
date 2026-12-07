import heapq
from collections import defaultdict


def window_medians(readings: list[int], k: int) -> list[float]:
    low = []  # lower half, negated (a max-heap)
    high = []  # upper half (a min-heap)
    pending = defaultdict(int)  # values waiting to be removed
    sizes = [0, 0]  # live sizes of low and high (heaps may still hold pending values)

    def prune(heap: list, sign: int) -> None:  # pop pending values sitting on top
        while heap and pending[sign * heap[0]]:
            pending[sign * heap[0]] -= 1
            heapq.heappop(heap)

    def rebalance() -> None:  # keep sizes[0] == sizes[1] or sizes[0] == sizes[1] + 1
        if sizes[0] > sizes[1] + 1:
            heapq.heappush(high, -heapq.heappop(low))
            sizes[0] -= 1
            sizes[1] += 1
            prune(low, -1)
        elif sizes[0] < sizes[1]:
            heapq.heappush(low, -heapq.heappop(high))
            sizes[1] -= 1
            sizes[0] += 1
            prune(high, 1)

    def insert(x: int) -> None:
        if not low or x <= -low[0]:
            heapq.heappush(low, -x)
            sizes[0] += 1
        else:
            heapq.heappush(high, x)
            sizes[1] += 1
        rebalance()

    def erase(x: int) -> None:
        pending[x] += 1
        if x <= -low[0]:  # x lives in the lower half
            sizes[0] -= 1
            if x == -low[0]:
                prune(low, -1)
        else:
            sizes[1] -= 1
            if high and x == high[0]:
                prune(high, 1)
        rebalance()

    def median() -> float:
        return float(-low[0]) if k % 2 else (-low[0] + high[0]) / 2

    for x in readings[:k]:
        insert(x)
    result = [median()]
    for i in range(k, len(readings)):
        insert(readings[i])
        erase(readings[i - k])
        result.append(median())
    return result
