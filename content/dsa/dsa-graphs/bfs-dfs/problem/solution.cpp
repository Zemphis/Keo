int countPlots(const vector<string>& field) {
    int rows = field.size(), cols = field[0].size();
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    int plots = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (seen[r][c]) continue;
            plots++;  // a new plot starts here; mark all of it
            vector<pair<int, int>> st = {{r, c}};
            seen[r][c] = true;
            while (!st.empty()) {
                auto [ur, uc] = st.back();
                st.pop_back();
                for (int d = 0; d < 4; d++) {
                    int nr = ur + dr[d], nc = uc + dc[d];
                    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
                    if (seen[nr][nc] || field[nr][nc] != field[ur][uc]) continue;
                    seen[nr][nc] = true;
                    st.push_back({nr, nc});
                }
            }
        }
    return plots;
}
