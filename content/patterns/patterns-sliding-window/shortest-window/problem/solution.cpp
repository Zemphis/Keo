int shortestStretch(const vector<int>& type, const vector<int>& stock, const vector<int>& need) {
    int n = type.size(), m = need.size();
    int required = 0;  // types with a positive need
    for (int t = 0; t < m; t++)
        if (need[t] > 0) required++;

    vector<long long> have(m, 0);
    int met = 0, best = INT_MAX, l = 0;
    for (int r = 0; r < n; r++) {
        int t = type[r];
        bool before = have[t] >= need[t];
        have[t] += stock[r];
        if (need[t] > 0 && !before && have[t] >= need[t]) met++;  // type t just became covered

        while (met == required) {  // valid: record, then try a shorter stretch
            best = min(best, r - l + 1);
            int u = type[l];
            bool was = have[u] >= need[u];
            have[u] -= stock[l];
            if (need[u] > 0 && was && have[u] < need[u]) met--;
            l++;
        }
    }
    return best == INT_MAX ? -1 : best;
}
