long long closestPairGap(const vector<int>& weights, int target) {
    int l = 0, r = (int)weights.size() - 1;
    long long best = LLONG_MAX;
    while (l < r) {
        long long s = (long long)weights[l] + weights[r];  // up to 2e9 in absolute value
        long long gap = s >= target ? s - target : target - s;
        best = min(best, gap);
        if (s < target) l++;       // too light: weights[l] can't do better with anyone left
        else if (s > target) r--;  // too heavy: weights[r] can't do better
        else break;                // exact match
    }
    return best;
}
