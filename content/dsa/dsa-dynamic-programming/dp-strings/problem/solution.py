VOWELS = set("aeiou")


def repair_cost(
    typed: str, intended: str, insert_cost: int, delete_cost: int, swap_same_kind: int, swap_other_kind: int
) -> int:
    n, m = len(typed), len(intended)
    # dp[i][j] = cheapest way to turn typed[:i] into intended[:j]
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        dp[i][0] = i * delete_cost
    for j in range(m + 1):
        dp[0][j] = j * insert_cost
    for i in range(1, n + 1):
        x = typed[i - 1]
        for j in range(1, m + 1):
            y = intended[j - 1]
            if x == y:
                replace = 0
            else:
                replace = swap_same_kind if (x in VOWELS) == (y in VOWELS) else swap_other_kind
            dp[i][j] = min(
                dp[i - 1][j] + delete_cost,  # delete x
                dp[i][j - 1] + insert_cost,  # insert y
                dp[i - 1][j - 1] + replace,  # keep or replace x with y
            )
    return dp[n][m]
