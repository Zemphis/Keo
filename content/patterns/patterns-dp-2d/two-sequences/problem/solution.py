def count_merges(first: str, second: str, merged: str) -> int:
    MOD = 1_000_000_007
    n, m = len(first), len(second)
    if n + m != len(merged):
        return 0
    # ways[i][j]: ways to build merged[:i + j] from first[:i] and second[:j]
    ways = [[0] * (m + 1) for _ in range(n + 1)]
    ways[0][0] = 1
    for i in range(n + 1):
        for j in range(m + 1):
            if i == 0 and j == 0:
                continue
            last = merged[i + j - 1]
            w = 0
            if i > 0 and first[i - 1] == last:  # last song from first
                w += ways[i - 1][j]
            if j > 0 and second[j - 1] == last:  # last song from second
                w += ways[i][j - 1]
            ways[i][j] = w % MOD
    return ways[n][m]
