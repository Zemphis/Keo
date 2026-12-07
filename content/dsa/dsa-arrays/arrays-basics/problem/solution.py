def longest_steady_run(readings: list[int], k: int) -> int:
    if not readings:
        return 0
    best = current = 1  # current: length of the steady stretch ending at i
    for i in range(1, len(readings)):
        current = current + 1 if abs(readings[i] - readings[i - 1]) <= k else 1
        best = max(best, current)
    return best
