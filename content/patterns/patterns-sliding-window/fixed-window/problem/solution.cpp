int quietestStart(const vector<int>& noise, int k) {
    int n = noise.size();
    long long total = 0, best = LLONG_MAX;
    int bestStart = 0;
    for (int r = 0; r < n; r++) {
        total += noise[r];
        if (r >= k) total -= noise[r - k];  // minute r - k leaves the window
        if (r >= k - 1 && total < best) {   // strict, so ties keep the earliest block
            best = total;
            bestStart = r - k + 1;
        }
    }
    return bestStart;
}
