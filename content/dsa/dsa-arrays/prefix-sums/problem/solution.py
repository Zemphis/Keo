from collections import defaultdict


def count_windows(deltas: list[int], target: int, min_len: int) -> int:
    n = len(deltas)
    prefix = [0] * (n + 1)
    for i, d in enumerate(deltas):
        prefix[i + 1] = prefix[i] + d
    # Counts of prefix[l] for every left end l that is at least min_len before the current end.
    eligible = defaultdict(int)
    count = 0
    for end in range(min_len, n + 1):
        eligible[prefix[end - min_len]] += 1  # left end l = end - min_len just became allowed
        count += eligible.get(prefix[end] - target, 0)
    return count
