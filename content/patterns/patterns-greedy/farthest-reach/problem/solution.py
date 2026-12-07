def fewest_hops(spring: list[int]) -> int:
    n = len(spring)
    hops = end = far = 0  # stones up to `end` are reachable with `hops` hops
    for i in range(n - 1):
        far = max(far, i + spring[i])
        if i == end:  # every stone of this level has been looked at
            if far <= i:
                return -1
            hops += 1
            end = far
            if end >= n - 1:
                break
    return hops
