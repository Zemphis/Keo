// One 90-degree clockwise turn: an R x C image becomes C x R, and (r, c) moves to (c, R - 1 - r).
vector<vector<int>> rotateOnce(const vector<vector<int>>& g) {
    int rows = g.size(), cols = g[0].size();
    vector<vector<int>> out(cols, vector<int>(rows));
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) out[c][rows - 1 - r] = g[r][c];
    return out;
}

vector<vector<int>> rotateTurns(const vector<vector<int>>& image, int k) {
    vector<vector<int>> result = image;
    for (int t = 0; t < k % 4; t++) result = rotateOnce(result);  // four turns change nothing
    return result;
}
