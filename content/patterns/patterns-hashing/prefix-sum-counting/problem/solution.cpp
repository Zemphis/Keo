int longestEvenRun(const string& beads) {
    // State after a prefix: (countA - countB, countB - countC). A piece is balanced
    // exactly when the states at its two ends are equal.
    auto pack = [](long long x, long long y) { return (x + 200000) * 400001 + (y + 200000); };
    unordered_map<long long, int> first;  // state -> first prefix index with it
    int a = 0, b = 0, c = 0, best = 0;
    first[pack(0, 0)] = 0;  // the empty prefix
    for (int j = 1; j <= (int)beads.size(); j++) {
        char ch = beads[j - 1];
        if (ch == 'a') a++;
        else if (ch == 'b') b++;
        else c++;
        long long key = pack(a - b, b - c);
        auto it = first.find(key);
        if (it != first.end()) best = max(best, j - it->second);  // earliest start gives the longest piece
        else first[key] = j;
    }
    return best;
}
