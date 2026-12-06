int maxApples(const vector<vector<int>>& orchard) {
    int R = orchard.size(), C = orchard[0].size();
    const int NONE = -1;  // unreachable (apple counts are never negative)
    vector<vector<int>> best(R, vector<int>(C, NONE));
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (orchard[r][c] == -1) continue;  // rock
            if (r == 0 && c == 0) {
                best[r][c] = orchard[r][c];
                continue;
            }
            int from = NONE;
            if (r > 0) from = max(from, best[r - 1][c]);
            if (c > 0) from = max(from, best[r][c - 1]);
            if (from != NONE) best[r][c] = from + orchard[r][c];
        }
    return best[R - 1][C - 1];
}
