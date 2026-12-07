def pick_squads(skill: list[int], k: int, target: int) -> list[list[int]]:
    n = len(skill)
    out = []
    cur = []

    def choose(start: int, remaining: int, total: int) -> None:
        if remaining == 0:
            if total == target:
                out.append(cur[:])  # a copy: cur keeps changing
            return
        # Picking `remaining` non-adjacent runners from position i needs n - i >= 2 * remaining - 1.
        for i in range(start, n - 2 * remaining + 2):
            if total + skill[i] > target:  # skills are non-negative, so this branch can't recover
                continue
            cur.append(i)
            choose(i + 2, remaining - 1, total + skill[i])  # skip the neighbour
            cur.pop()

    choose(0, k, 0)
    return out
