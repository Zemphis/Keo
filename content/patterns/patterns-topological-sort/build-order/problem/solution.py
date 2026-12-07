import heapq


def assembly_order(n: int, rules: list[list[int]]) -> list[int]:
    after = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in rules:
        after[a].append(b)
        indeg[b] += 1
    ready = [p for p in range(n) if indeg[p] == 0]  # smallest available part first
    heapq.heapify(ready)
    order = []
    while ready:
        p = heapq.heappop(ready)
        order.append(p)
        for q in after[p]:
            indeg[q] -= 1
            if indeg[q] == 0:
                heapq.heappush(ready, q)
    return order if len(order) == n else []  # a cycle blocks some parts
