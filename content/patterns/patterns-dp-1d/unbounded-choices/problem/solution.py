def cheapest_packing(sizes: list[int], costs: list[int], volume: int) -> int:
    INF = float("inf")
    best = [INF] * (volume + 1)  # best[v] = cheapest exact packing of v litres
    best[0] = 0
    boxes = list(zip(sizes, costs))
    for v in range(1, volume + 1):
        for size, cost in boxes:
            if size <= v and best[v - size] + cost < best[v]:  # last box is of this type
                best[v] = best[v - size] + cost
    return -1 if best[volume] == INF else best[volume]
