def shortest_stretch(type: list[int], stock: list[int], need: list[int]) -> int:
    required = sum(1 for x in need if x > 0)  # types with a positive need
    have = [0] * len(need)
    met = left = 0
    best = None
    for right, t in enumerate(type):
        before = have[t] >= need[t]
        have[t] += stock[right]
        if need[t] > 0 and not before and have[t] >= need[t]:  # type t just became covered
            met += 1
        while met == required:  # valid: record, then try a shorter stretch
            if best is None or right - left + 1 < best:
                best = right - left + 1
            u = type[left]
            was = have[u] >= need[u]
            have[u] -= stock[left]
            if need[u] > 0 and was and have[u] < need[u]:
                met -= 1
            left += 1
    return -1 if best is None else best
