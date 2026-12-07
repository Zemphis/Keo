def lit_length(lamps: list[list[int]]) -> int:
    total = 0
    block = None  # current merged block [start, end)
    for start, end in sorted(lamps):  # by start
        if block and start <= block[1]:
            block[1] = max(block[1], end)  # overlaps or touches: extend
        else:
            if block:
                total += block[1] - block[0]  # finish the previous block
            block = [start, end]
    if block:
        total += block[1] - block[0]
    return total
