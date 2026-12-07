import bisect


def max_earnings(requests: list[list[int]]) -> int:
    requests = sorted(requests, key=lambda r: r[1])
    ends = [r[1] for r in requests]
    best = [0] * (len(requests) + 1)  # best[i] = max pay using the first i requests (by end time)
    for i, (start, _end, pay) in enumerate(requests, 1):
        # Requests ending by this one's start are compatible; they form the prefix of length p.
        p = bisect.bisect_right(ends, start)
        best[i] = max(best[i - 1], best[p] + pay)
    return best[-1]
