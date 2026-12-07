from collections import deque


def can_split(n: int, conflicts: list[list[int]]) -> bool:
    adj = [[] for _ in range(n)]
    for a, b in conflicts:
        adj[a].append(b)
        adj[b].append(a)
    shift = [-1] * n  # -1 = not assigned yet
    for s in range(n):
        if shift[s] != -1:  # each group of connected volunteers separately
            continue
        shift[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if shift[v] == -1:
                    shift[v] = 1 - shift[u]
                    queue.append(v)
                elif shift[v] == shift[u]:
                    return False  # a conflicting pair forced onto the same shift
    return True
