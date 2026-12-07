def exact_change(coins: list[int], amount: int) -> list[list[int]]:
    coins = sorted(coins)
    out = []
    cur = []

    def pay(start: int, remaining: int) -> None:
        if remaining == 0:
            out.append(cur[:])
            return
        for i in range(start, len(coins)):
            if i > start and coins[i] == coins[i - 1]:  # this value was already tried at this depth
                continue
            if coins[i] > remaining:  # sorted: every later coin is too big too
                break
            cur.append(coins[i])
            pay(i + 1, remaining - coins[i])  # each coin at most once
            cur.pop()

    pay(0, amount)
    return out
