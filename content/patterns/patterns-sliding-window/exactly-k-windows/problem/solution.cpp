// Stretches with at most `limit` echoes (tracks appearing at least twice).
long long atMostEchoes(const vector<int>& tracks, int limit) {
    if (limit < 0) return 0;
    unordered_map<int, int> cnt;
    int rep = 0, l = 0;
    long long total = 0;
    for (int r = 0; r < (int)tracks.size(); r++) {
        if (++cnt[tracks[r]] == 2) rep++;  // this track just became an echo
        while (rep > limit)
            if (--cnt[tracks[l++]] == 1) rep--;  // dropped back to a single play
        total += r - l + 1;  // every start from l to r is valid
    }
    return total;
}

long long countEchoStretches(const vector<int>& tracks, int k) {
    return atMostEchoes(tracks, k) - atMostEchoes(tracks, k - 1);
}
