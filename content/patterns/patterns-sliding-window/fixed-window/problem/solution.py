def quietest_start(noise: list[int], k: int) -> int:
    total = sum(noise[:k])
    best, best_start = total, 0
    for r in range(k, len(noise)):
        total += noise[r] - noise[r - k]  # minute r joins, minute r - k leaves
        if total < best:  # strict, so ties keep the earliest block
            best, best_start = total, r - k + 1
    return best_start
