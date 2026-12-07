from collections import deque


def launch_time(durations: list[int], deps: list[list[int]]) -> int:
    n = len(durations)
    after = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in deps:
        after[a].append(b)
        indeg[b] += 1
    ready = deque(t for t in range(n) if indeg[t] == 0)
    start = [0] * n  # earliest start, final once a task becomes ready
    last_finish = processed = 0
    while ready:
        u = ready.popleft()
        processed += 1
        finish = start[u] + durations[u]
        last_finish = max(last_finish, finish)
        for v in after[u]:
            start[v] = max(start[v], finish)  # v waits for its slowest prerequisite
            indeg[v] -= 1
            if indeg[v] == 0:
                ready.append(v)
    return last_finish if processed == n else -1
