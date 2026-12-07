def study_circles(n: int, pairs: list[list[int]]) -> int:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]  # path halving
            x = parent[x]
        return x

    circles = n
    for a, b in pairs:
        a, b = find(a), find(b)
        if a == b:  # already in the same circle
            continue
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a
        size[a] += size[b]
        circles -= 1  # two circles merged
    return circles
