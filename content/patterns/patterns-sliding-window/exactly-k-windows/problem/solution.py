from collections import defaultdict


def at_most(tracks: list[int], limit: int) -> int:
    # Stretches with at most `limit` echoes (tracks appearing at least twice).
    if limit < 0:
        return 0
    count = defaultdict(int)
    echoes = left = total = 0
    for right, t in enumerate(tracks):
        count[t] += 1
        if count[t] == 2:  # this track just became an echo
            echoes += 1
        while echoes > limit:
            count[tracks[left]] -= 1
            if count[tracks[left]] == 1:  # dropped back to a single play
                echoes -= 1
            left += 1
        total += right - left + 1  # every start from left to right is valid
    return total


def count_echo_stretches(tracks: list[int], k: int) -> int:
    return at_most(tracks, k) - at_most(tracks, k - 1)
