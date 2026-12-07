def fits(weights: list[int], trucks: int, max_crates: int, cap: int) -> bool:
    # Can the crates be loaded, in order, into at most `trucks` trucks with load <= cap and <= max_crates each?
    used, load, crates = 1, 0, 0
    for w in weights:
        if w > cap:
            return False
        if load + w > cap or crates == max_crates:  # this truck is full: start the next one
            used += 1
            load = crates = 0
        load += w
        crates += 1
    return used <= trucks


def min_heaviest_truck(weights: list[int], trucks: int, max_crates: int) -> int:
    lo, hi = 0, sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if fits(weights, trucks, max_crates, mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
