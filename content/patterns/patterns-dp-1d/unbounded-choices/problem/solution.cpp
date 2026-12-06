long long cheapestPacking(const vector<int>& sizes, const vector<int>& costs, int volume) {
    const long long IMPOSSIBLE = LLONG_MAX;
    vector<long long> best(volume + 1, IMPOSSIBLE);  // best[v] = cheapest exact packing of v litres
    best[0] = 0;
    for (int v = 1; v <= volume; v++)
        for (size_t i = 0; i < sizes.size(); i++) {
            if (sizes[i] > v || best[v - sizes[i]] == IMPOSSIBLE) continue;
            best[v] = min(best[v], best[v - sizes[i]] + costs[i]);  // last box is of type i
        }
    return best[volume] == IMPOSSIBLE ? -1 : best[volume];
}
