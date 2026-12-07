def count_cousin_pairs(vals: list[int], left: list[int], right: list[int]) -> int:
    if not vals:
        return 0
    pairs = 0
    level = [0]
    while level:
        c = len(level)
        pairs += c * (c - 1) // 2  # all same-generation pairs
        nxt = []
        sibling_pairs = 0
        for u in level:
            if left[u] != -1:
                nxt.append(left[u])
            if right[u] != -1:
                nxt.append(right[u])
            if left[u] != -1 and right[u] != -1:  # these two share a parent
                sibling_pairs += 1
        pairs -= sibling_pairs  # remove pairs that are siblings on the next level
        level = nxt
    return pairs
