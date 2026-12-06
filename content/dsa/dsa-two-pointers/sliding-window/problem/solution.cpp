int longestVaried(const vector<int>& artists, int k) {
    unordered_map<int, int> cnt;  // plays per artist inside the window
    int l = 0, best = 0;
    for (int r = 0; r < (int)artists.size(); r++) {
        cnt[artists[r]]++;
        // Only the artist just added can be over the limit.
        while (cnt[artists[r]] > k) cnt[artists[l++]]--;
        best = max(best, r - l + 1);
    }
    return best;
}
