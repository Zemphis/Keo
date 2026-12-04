int longestSteadyRun(const vector<int>& readings, int k) {
    if (readings.empty()) return 0;
    int best = 1;
    int current = 1;  // length of the steady stretch ending at index i
    for (size_t i = 1; i < readings.size(); ++i) {
        // 64-bit difference: a cheap guard if the value range ever grows.
        long long diff = (long long)readings[i] - readings[i - 1];
        if (diff < 0) diff = -diff;
        current = diff <= k ? current + 1 : 1;
        best = max(best, current);
    }
    return best;
}
