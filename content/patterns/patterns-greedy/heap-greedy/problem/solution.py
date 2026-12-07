import heapq


def max_workshops(hours: list[int], closes: list[int]) -> int:
    attended = []  # hours of the workshops kept so far, negated: a max-heap
    now = 0
    for i in sorted(range(len(hours)), key=lambda i: closes[i]):
        now += hours[i]
        heapq.heappush(attended, -hours[i])
        if now > closes[i]:  # past this room's closing time: give up the longest workshop
            now += heapq.heappop(attended)  # adds a negative number
    return len(attended)
