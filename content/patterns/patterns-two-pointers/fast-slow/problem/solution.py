def rumour_shape(tells_next: list[int], start: int) -> list[int]:
    nxt = tells_next
    # Phase 1: slow moves 1 step, fast moves 2, until they meet inside the loop.
    slow = nxt[start]
    fast = nxt[nxt[start]]
    while slow != fast:
        slow = nxt[slow]
        fast = nxt[nxt[fast]]
    # Phase 2: from start and from the meeting point, step together; they meet at the loop's entrance.
    tail = 0
    slow = start
    while slow != fast:
        slow = nxt[slow]
        fast = nxt[fast]
        tail += 1
    # Phase 3: walk once around the loop.
    loop = 1
    x = nxt[slow]
    while x != slow:
        x = nxt[x]
        loop += 1
    return [tail, loop]
