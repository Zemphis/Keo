def last_safe_day(levels: list[int], min_level: int) -> int:
    # levels >= min_level holds for a prefix of days (non-increasing data). Find the first day it fails.
    lo, hi = 0, len(levels)
    while lo < hi:
        mid = (lo + hi) // 2
        if levels[mid] < min_level:  # too low: the boundary is at mid or earlier
            hi = mid
        else:
            lo = mid + 1
    return lo - 1  # the last safe day is just before the first unsafe one (-1 if none)
