int longestNesting(vector<vector<int>> boxes) {
    for (auto& b : boxes)
        if (b[0] > b[1]) swap(b[0], b[1]);  // turn each box so it is (short side, long side)
    // Short side ascending; equal short sides by long side descending so they can't chain.
    sort(boxes.begin(), boxes.end(), [](const vector<int>& p, const vector<int>& q) {
        return p[0] != q[0] ? p[0] < q[0] : p[1] > q[1];
    });
    vector<int> tails;  // tails[k] = smallest long side ending a chain of k + 1 boxes
    for (const auto& b : boxes) {
        auto it = lower_bound(tails.begin(), tails.end(), b[1]);  // strictly increasing
        if (it == tails.end()) tails.push_back(b[1]);
        else *it = b[1];
    }
    return tails.size();
}
