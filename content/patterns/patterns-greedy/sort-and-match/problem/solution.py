def max_repairs(torque: list[int], wrenches: list[int]) -> int:
    need = sorted(torque)
    i = 0  # loosest bolt not yet repaired
    for w in sorted(wrenches):  # wrenches from weakest to strongest
        if i < len(need) and w >= need[i]:
            i += 1
    return i
