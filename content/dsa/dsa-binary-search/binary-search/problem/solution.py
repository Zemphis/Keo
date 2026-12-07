def first_at_least(points: list[int], x: int) -> int:
    # First index i with points[i] >= x (or len(points) if there is none).
    lo, hi = 0, len(points)
    while lo < hi:
        mid = (lo + hi) // 2
        if points[mid] >= x:
            hi = mid
        else:
            lo = mid + 1
    return lo


def count_in_range(points: list[int], lo: int, hi: int) -> int:
    if lo > hi:
        return 0
    # Values in [lo, hi] occupy indices [first_at_least(lo), first_at_least(hi + 1)).
    return first_at_least(points, hi + 1) - first_at_least(points, lo)
