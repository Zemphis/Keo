import heapq


def alert_time(n: int, links: list[list[int]], source: int, stations: list[int]) -> int:
    adj = [[] for _ in range(n)]  # one-way: a -> (b, delay)
    for a, b, delay in links:
        adj[a].append((b, delay))
    INF = float("inf")
    dist = [INF] * n
    dist[source] = 0
    heap = [(0, source)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:  # stale entry
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    last = 0
    for s in stations:
        if dist[s] == INF:  # never reached
            return -1
        last = max(last, dist[s])
    return last
