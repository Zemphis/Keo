from collections import deque


def can_run_all(n: int, rules: list[list[int]]) -> bool:
    after = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in rules:
        after[a].append(b)  # a must run before b
        indeg[b] += 1
    ready = deque(s for s in range(n) if indeg[s] == 0)
    ran = 0
    while ready:
        s = ready.popleft()
        ran += 1
        for t in after[s]:
            indeg[t] -= 1
            if indeg[t] == 0:
                ready.append(t)
    return ran == n  # steps on or behind a cycle never become ready
