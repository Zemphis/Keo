int countBelow(const vector<int>& readings, int x) {
    int n = readings.size();
    // Rotation point: first index whose value is at most the last value (the minimum).
    int lo = 0, hi = n - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (readings[mid] <= readings.back()) hi = mid;
        else lo = mid + 1;
    }
    int p = lo;
    // readings[p..n) and readings[0..p) are each sorted; count values < x in both.
    int inSecond = lower_bound(readings.begin() + p, readings.end(), x) - (readings.begin() + p);
    int inFirst = lower_bound(readings.begin(), readings.begin() + p, x) - readings.begin();
    return inSecond + inFirst;
}
