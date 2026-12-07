import bisect


def count_below(readings: list[int], x: int) -> int:
    n = len(readings)
    # Rotation point: first index whose value is at most the last value (the minimum).
    lo, hi = 0, n - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if readings[mid] <= readings[-1]:
            hi = mid
        else:
            lo = mid + 1
    p = lo
    # readings[p:] and readings[:p] are each sorted; count values < x in both.
    return (bisect.bisect_left(readings, x, p, n) - p) + bisect.bisect_left(readings, x, 0, p)
