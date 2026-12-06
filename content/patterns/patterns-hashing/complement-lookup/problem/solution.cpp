long long countBudgetPairs(const vector<int>& prices, int budget) {
    unordered_map<long long, int> seen;  // price -> dishes with that price so far
    long long pairs = 0;
    for (int p : prices) {
        auto it = seen.find((long long)budget - p);
        if (it != seen.end()) pairs += it->second;  // p pairs with each earlier partner
        seen[p]++;                                  // record after looking up: no self-pairs
    }
    return pairs;
}
