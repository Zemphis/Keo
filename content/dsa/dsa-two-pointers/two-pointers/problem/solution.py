def clean_readings(readings: list[int], lo: int, hi: int) -> None:
    write = 0  # readings[:write] is the cleaned log so far
    for v in readings:
        if v < lo or v > hi:
            continue  # glitch
        if write > 0 and v == readings[write - 1]:
            continue  # no change
        readings[write] = v
        write += 1
    del readings[write:]
