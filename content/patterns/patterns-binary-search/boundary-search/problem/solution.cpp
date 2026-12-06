int lastSafeDay(const vector<int>& levels, int minLevel) {
    // levels >= minLevel holds for a prefix of days (non-increasing data). Find the first day it fails.
    int lo = 0, hi = levels.size();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (levels[mid] < minLevel) hi = mid;  // too low: the boundary is at mid or earlier
        else lo = mid + 1;
    }
    return lo - 1;  // the last safe day is just before the first unsafe one (-1 if none)
}
