def min_semesters(n: int, prereqs: list[list[int]]) -> int:
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for before, after in prereqs:
        adj[before].append(after)
        indeg[after] += 1
    current = [c for c in range(n) if indeg[c] == 0]
    semesters = taken = 0
    while current:  # one iteration = one semester
        semesters += 1
        taken += len(current)
        nxt = []
        for u in current:
            for v in adj[u]:
                indeg[v] -= 1
                if indeg[v] == 0:  # all prerequisites now done
                    nxt.append(v)
        current = nxt
    return semesters if taken == n else -1
