from collections import deque


def shortest_dig(mine: list[str], charges: int) -> int:
    rows, cols = len(mine), len(mine[0])
    # The state is (row, col, charges left): the same tile with more charges left is a different state.
    seen = {(0, 0, charges)}
    queue = deque([(0, 0, charges, 0)])  # r, c, charges left, moves so far
    while queue:
        r, c, j, d = queue.popleft()
        if r == rows - 1 and c == cols - 1:  # first arrival in BFS order is the shortest
            return d
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if not (0 <= nr < rows and 0 <= nc < cols):
                continue
            nj = j - (mine[nr][nc] == "#")  # drilling into rock costs a charge
            if nj >= 0 and (nr, nc, nj) not in seen:
                seen.add((nr, nc, nj))
                queue.append((nr, nc, nj, d + 1))
    return -1
