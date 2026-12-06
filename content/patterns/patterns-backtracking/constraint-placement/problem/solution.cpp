struct Gallery {
    const vector<string>& floor;
    int n, k;
    vector<bool> colUsed, diagUsed, antiUsed;
    long long ways = 0;

    Gallery(const vector<string>& f, int guards)
        : floor(f), n(f.size()), k(guards), colUsed(n), diagUsed(2 * n - 1), antiUsed(2 * n - 1) {}

    void place(int row, int placed) {
        if (placed == k) {  // the remaining rows stay empty: one arrangement
            ways++;
            return;
        }
        if (n - row < k - placed) return;  // not enough rows left (also covers row == n)
        place(row + 1, placed);            // leave this row without a guard
        for (int c = 0; c < n; c++) {
            int d = row - c + n - 1, a = row + c;
            if (floor[row][c] == '#' || colUsed[c] || diagUsed[d] || antiUsed[a]) continue;
            colUsed[c] = diagUsed[d] = antiUsed[a] = true;
            place(row + 1, placed + 1);
            colUsed[c] = diagUsed[d] = antiUsed[a] = false;  // undo
        }
    }
};

long long guardArrangements(const vector<string>& floor, int k) {
    Gallery g(floor, k);
    g.place(0, 0);
    return g.ways;
}
