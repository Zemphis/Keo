def networks_after_each(n: int, cables: list[list[int]]) -> list[int]:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]  # path halving
            x = parent[x]
        return x

    networks = n
    result = []
    for a, b in cables:
        a, b = find(a), find(b)
        if a != b:  # two networks merge into one
            if size[a] < size[b]:
                a, b = b, a
            parent[b] = a
            size[a] += size[b]
            networks -= 1
        result.append(networks)
    return result
