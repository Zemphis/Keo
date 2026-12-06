// First index i with points[i] >= x (or n if there is none).
int firstAtLeast(const vector<int>& points, long long x) {
    int lo = 0, hi = points.size();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (points[mid] >= x) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

int countInRange(const vector<int>& points, int lo, int hi) {
    if (lo > hi) return 0;
    // Values in [lo, hi] occupy indices [firstAtLeast(lo), firstAtLeast(hi + 1)).
    return firstAtLeast(points, (long long)hi + 1) - firstAtLeast(points, lo);
}
