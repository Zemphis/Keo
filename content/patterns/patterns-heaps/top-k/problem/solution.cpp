vector<int> topScorers(const vector<int>& scores, int k) {
    // better(a, b): player a ranks above player b.
    auto better = [&](int a, int b) {
        if (scores[a] != scores[b]) return scores[a] > scores[b];
        return a < b;
    };
    // With `better` as the comparator, the heap's top is the worst-ranked player kept: the one to evict.
    priority_queue<int, vector<int>, decltype(better)> kept(better);
    for (int i = 0; i < (int)scores.size(); i++) {
        kept.push(i);
        if ((int)kept.size() > k) kept.pop();
    }
    vector<int> result;
    while (!kept.empty()) {  // pops from worst to best
        result.push_back(kept.top());
        kept.pop();
    }
    reverse(result.begin(), result.end());
    return result;
}
