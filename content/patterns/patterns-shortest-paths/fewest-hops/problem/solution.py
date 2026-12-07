from collections import deque


def introductions(n: int, friendships: list[list[int]], from_: int, to: int) -> int:
    adj = [[] for _ in range(n)]
    for a, b in friendships:
        adj[a].append(b)
        adj[b].append(a)  # friendship is mutual
    dist = [-1] * n
    dist[from_] = 0
    queue = deque([from_])
    while queue:
        u = queue.popleft()
        if u == to:  # BFS reaches it first through a shortest chain
            break
        for v in adj[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                queue.append(v)
    return dist[to]
