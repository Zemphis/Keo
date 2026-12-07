def level_spread(vals: list[int], left: list[int], right: list[int]) -> list[int]:
    result = []
    level = [0] if vals else []
    while level:
        depth_vals = [vals[u] for u in level]  # nodes on this depth
        result.append(max(depth_vals) - min(depth_vals))
        nxt = []
        for u in level:
            if left[u] != -1:
                nxt.append(left[u])
            if right[u] != -1:
                nxt.append(right[u])
        level = nxt
    return result
