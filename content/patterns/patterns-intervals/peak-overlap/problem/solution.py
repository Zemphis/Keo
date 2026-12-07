def peak_chairs(meetings: list[list[int]]) -> int:
    events = []  # (time, change in chairs)
    for start, end, chairs in meetings:
        events.append((start, chairs))  # chairs taken
        events.append((end, -chairs))  # chairs freed
    events.sort()  # equal times: negative (end) before positive (start)
    in_use = peak = 0
    for _, change in events:
        in_use += change
        peak = max(peak, in_use)
    return peak
