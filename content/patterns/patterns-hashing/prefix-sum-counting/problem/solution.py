def longest_even_run(beads: str) -> int:
    # State after a prefix: (count_a - count_b, count_b - count_c). A piece is balanced
    # exactly when the states at its two ends are equal.
    first = {(0, 0): 0}  # state -> first prefix index with it (the empty prefix)
    a = b = c = best = 0
    for j, ch in enumerate(beads, 1):
        if ch == "a":
            a += 1
        elif ch == "b":
            b += 1
        else:
            c += 1
        key = (a - b, b - c)
        if key in first:
            best = max(best, j - first[key])  # earliest start gives the longest piece
        else:
            first[key] = j
    return best
