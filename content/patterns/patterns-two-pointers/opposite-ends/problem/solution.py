def closest_pair_gap(weights: list[int], target: int) -> int:
    l, r = 0, len(weights) - 1
    best = None
    while l < r:
        s = weights[l] + weights[r]
        gap = abs(s - target)
        if best is None or gap < best:
            best = gap
        if s < target:  # too light: weights[l] can't do better with anyone left
            l += 1
        elif s > target:  # too heavy: weights[r] can't do better
            r -= 1
        else:  # exact match
            break
    return best
