def fits(sites: list[int], k: int, gap: int) -> bool:
    # Can k tents be placed on the sorted sites with every gap at least `gap`?
    placed, last = 1, sites[0]  # greedy: always use the first site
    for x in sites:
        if x - last >= gap:
            placed += 1
            last = x
            if placed >= k:
                return True
    return placed >= k


def max_min_gap(sites: list[int], k: int) -> int:
    sites = sorted(sites)
    lo, hi = 0, sites[-1] - sites[0]  # the answer is in [lo, hi]
    while lo < hi:
        mid = (lo + hi + 1) // 2  # round up: the feasible side keeps mid
        if fits(sites, k, mid):
            lo = mid
        else:
            hi = mid - 1
    return lo
