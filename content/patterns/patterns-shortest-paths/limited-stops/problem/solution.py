def cheapest_trip(n: int, flights: list[list[int]], from_: int, to: int, max_stops: int) -> int:
    INF = float("inf")
    price = [INF] * n  # cheapest price using at most r flights after round r
    price[from_] = 0
    for _ in range(max_stops + 1):  # max_stops + 1 flights at most
        nxt = price[:]  # extend only last round's trips by one flight
        for a, b, cost in flights:
            if price[a] + cost < nxt[b]:
                nxt[b] = price[a] + cost
        price = nxt
    return -1 if price[to] == INF else price[to]
