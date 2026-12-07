def can_travel(n: int, roads: list[list[int]], queries: list[list[int]]) -> list[bool]:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def unite(a: int, b: int) -> None:
        a, b = find(a), find(b)
        if a == b:
            return
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a
        size[a] += size[b]

    roads = sorted(roads, key=lambda r: r[2])
    answer = [False] * len(queries)
    nxt = 0  # first road not yet added
    for qi in sorted(range(len(queries)), key=lambda q: queries[q][2]):
        a, b, limit = queries[qi]
        while nxt < len(roads) and roads[nxt][2] <= limit:  # roads usable at this clearance
            unite(roads[nxt][0], roads[nxt][1])
            nxt += 1
        answer[qi] = find(a) == find(b)
    return answer
