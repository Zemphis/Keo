import bisect


def longest_nesting(boxes: list[list[int]]) -> int:
    boxes = [sorted(b) for b in boxes]  # turn each box so it is (short side, long side)
    # Short side ascending; equal short sides by long side descending so they can't chain.
    boxes.sort(key=lambda b: (b[0], -b[1]))
    tails = []  # tails[k] = smallest long side ending a chain of k + 1 boxes
    for _, long_side in boxes:
        i = bisect.bisect_left(tails, long_side)  # strictly increasing
        if i == len(tails):
            tails.append(long_side)
        else:
            tails[i] = long_side
    return len(tails)
