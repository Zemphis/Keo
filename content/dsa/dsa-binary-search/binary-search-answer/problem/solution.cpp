// Can k tents be placed on the sorted sites with every gap at least g?
bool fits(const vector<int>& sites, int k, int g) {
    int placed = 1, last = sites[0];  // greedy: always use the first site
    for (int x : sites)
        if (x - last >= g) {
            placed++;
            last = x;
            if (placed >= k) return true;
        }
    return placed >= k;
}

int maxMinGap(vector<int> sites, int k) {
    sort(sites.begin(), sites.end());
    int lo = 0, hi = sites.back() - sites.front();  // the answer is in [lo, hi]
    while (lo < hi) {
        int mid = lo + (hi - lo + 1) / 2;  // round up: the feasible side keeps mid
        if (fits(sites, k, mid)) lo = mid;
        else hi = mid - 1;
    }
    return lo;
}
