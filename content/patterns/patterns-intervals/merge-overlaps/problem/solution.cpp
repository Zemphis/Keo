long long litLength(vector<vector<int>> lamps) {
    sort(lamps.begin(), lamps.end());  // by start
    long long total = 0;
    bool open = false;
    long long curStart = 0, curEnd = 0;  // current merged block [curStart, curEnd)
    for (const auto& l : lamps) {
        if (open && l[0] <= curEnd) {
            curEnd = max(curEnd, (long long)l[1]);  // overlaps or touches: extend
        } else {
            if (open) total += curEnd - curStart;  // finish the previous block
            curStart = l[0];
            curEnd = l[1];
            open = true;
        }
    }
    if (open) total += curEnd - curStart;
    return total;
}
