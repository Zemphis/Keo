def cheapest_network(n: int, links: list[list[int]]) -> int:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = used = 0
    for a, b, cost in sorted(links, key=lambda l: l[2]):
        a, b = find(a), find(b)
        if a == b:  # already connected: this cable would close a cycle
            continue
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a
        size[a] += size[b]
        total += cost
        used += 1
        if used == n - 1:  # spanning tree complete
            break
    return total if used == n - 1 else -1
