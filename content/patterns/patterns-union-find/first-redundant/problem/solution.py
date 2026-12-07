def cables_needed(n: int, cables: list[list[int]]) -> int:
    if n == 1:
        return 0
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    groups = n
    for i, (a, b) in enumerate(cables):
        a, b = find(a), find(b)
        if a == b:  # already connected: this cable adds nothing
            continue
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a
        size[a] += size[b]
        groups -= 1
        if groups == 1:  # first moment everything is connected
            return i + 1
    return -1
