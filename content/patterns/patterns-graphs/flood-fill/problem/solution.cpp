int spillSize(const vector<string>& floor, int row, int col) {
    if (floor[row][col] == '#') return 0;
    int R = floor.size(), C = floor[0].size();
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    vector<vector<bool>> seen(R, vector<bool>(C, false));
    vector<pair<int, int>> st = {{row, col}};
    seen[row][col] = true;
    int covered = 0;
    while (!st.empty()) {
        auto [r, c] = st.back();
        st.pop_back();
        covered++;
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;  // off the floor
            if (seen[nr][nc] || floor[nr][nc] == '#') continue;    // visited or a shelf
            seen[nr][nc] = true;
            st.push_back({nr, nc});
        }
    }
    return covered;
}
