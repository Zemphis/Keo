from collections import deque


def worst_signal_distance(office: list[str]) -> int:
    rows, cols = len(office), len(office[0])
    dist = [[-1] * cols for _ in range(rows)]
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            if office[r][c] == "R":  # every router starts at distance 0
                dist[r][c] = 0
                queue.append((r, c))
    while queue:
        r, c = queue.popleft()
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= nr < rows and 0 <= nc < cols and office[nr][nc] != "#" and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))
    worst = 0
    for r in range(rows):
        for c in range(cols):
            if office[r][c] == "#":
                continue
            if dist[r][c] == -1:  # no router reaches this tile
                return -1
            worst = max(worst, dist[r][c])
    return worst
