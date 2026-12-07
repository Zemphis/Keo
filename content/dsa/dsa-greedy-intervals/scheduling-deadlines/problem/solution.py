def min_worst_delay(durations: list[int], deadlines: list[int]) -> int:
    order = sorted(range(len(durations)), key=lambda i: deadlines[i])  # earliest deadline first
    time = worst = 0
    for i in order:
        time += durations[i]
        worst = max(worst, time - deadlines[i])
    return worst
