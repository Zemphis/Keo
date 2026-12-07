import random


def kth_closest(stations: list[int], depot: int, k: int) -> int:
    dist = [abs(s - depot) for s in stations]
    target = k - 1  # index in sorted order
    while True:
        pivot = random.choice(dist)  # a random pivot makes bad splits unlikely
        smaller = [x for x in dist if x < pivot]
        equal = sum(1 for x in dist if x == pivot)
        if target < len(smaller):
            dist = smaller
        elif target < len(smaller) + equal:
            return pivot
        else:
            target -= len(smaller) + equal
            dist = [x for x in dist if x > pivot]
