int shortestDig(const vector<string>& mine, int charges) {
    int R = mine.size(), C = mine[0].size();
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    // seen[(r * C + c) * (charges + 1) + j]: tile (r, c) reached with j charges left
    vector<bool> seen((size_t)R * C * (charges + 1), false);
    auto id = [&](int r, int c, int j) { return ((size_t)r * C + c) * (charges + 1) + j; };
    queue<array<int, 4>> q;  // r, c, charges left, moves so far
    q.push({0, 0, charges, 0});
    seen[id(0, 0, charges)] = true;
    while (!q.empty()) {
        auto [r, c, j, d] = q.front();
        q.pop();
        if (r == R - 1 && c == C - 1) return d;  // first arrival in BFS order is the shortest
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
            int nj = j - (mine[nr][nc] == '#' ? 1 : 0);  // drilling into rock costs a charge
            if (nj < 0 || seen[id(nr, nc, nj)]) continue;
            seen[id(nr, nc, nj)] = true;
            q.push({nr, nc, nj, d + 1});
        }
    }
    return -1;
}
