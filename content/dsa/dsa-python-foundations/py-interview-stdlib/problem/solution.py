import heapq


def serve_order(arrival: list[int], duration: list[int]) -> list[int]:
    order = sorted(range(len(arrival)), key=lambda i: arrival[i])
    waiting = []
    now = 0
    k = 0
    served = []
    while len(served) < len(arrival):
        if not waiting and now < arrival[order[k]]:
            now = arrival[order[k]]
        while k < len(order) and arrival[order[k]] <= now:
            i = order[k]
            heapq.heappush(waiting, (duration[i], arrival[i], i))
            k += 1
        _, _, i = heapq.heappop(waiting)
        served.append(i)
        now += duration[i]
    return served
