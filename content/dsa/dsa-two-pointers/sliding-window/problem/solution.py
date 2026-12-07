from collections import defaultdict


def longest_varied(artists: list[int], k: int) -> int:
    count = defaultdict(int)  # plays per artist inside the window
    left = best = 0
    for right, a in enumerate(artists):
        count[a] += 1
        # Only the artist just added can be over the limit.
        while count[a] > k:
            count[artists[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best
