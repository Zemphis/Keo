long long bestLineup(const vector<int>& fee, const vector<int>& draw, int budget) {
    vector<long long> best(budget + 1, 0);  // best[w] = max draw with total fees <= w
    for (size_t i = 0; i < fee.size(); i++)
        for (int w = budget; w >= fee[i]; w--)  // downward: each act at most once
            best[w] = max(best[w], best[w - fee[i]] + draw[i]);
    return best[budget];
}
