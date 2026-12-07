import heapq


def cheapest_route(n: int, roads: list[list[int]], src: int, dst: int) -> int:
    adj = [[] for _ in range(n)]  # adj[a] = [(b, toll), ...]
    for a, b, toll in roads:
        adj[a].append((b, toll))
    dist = [None] * n
    dist[src] = 0
    heap = [(0, src)]  # (distance, town)
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:  # stale entry
            continue
        if u == dst:  # dst's distance is final once popped
            break
        for v, w in adj[u]:
            if dist[v] is None or d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return -1 if dist[dst] is None else dist[dst]
