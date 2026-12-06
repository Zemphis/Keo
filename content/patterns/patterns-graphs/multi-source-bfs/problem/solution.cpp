int worstSignalDistance(const vector<string>& office) {
    int R = office.size(), C = office[0].size();
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    vector<vector<int>> dist(R, vector<int>(C, -1));
    queue<pair<int, int>> q;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            if (office[r][c] == 'R') {  // every router starts at distance 0
                dist[r][c] = 0;
                q.push({r, c});
            }
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop();
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
            if (office[nr][nc] == '#' || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[r][c] + 1;
            q.push({nr, nc});
        }
    }
    int worst = 0;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (office[r][c] == '#') continue;
            if (dist[r][c] == -1) return -1;  // no router reaches this tile
            worst = max(worst, dist[r][c]);
        }
    return worst;
}
