def count_climbs(n: int, steps: list[int], broken: list[int]) -> int:
    MOD = 1_000_000_007
    rotten = set(broken)
    ways = [0] * (n + 1)  # ways[i] = sequences of moves ending on stair i
    ways[0] = 1
    for i in range(1, n + 1):
        if i in rotten:  # can't stand here: stays 0
            continue
        ways[i] = sum(ways[i - s] for s in steps if i - s >= 0) % MOD
    return ways[n]
