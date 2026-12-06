vector<string> rankPlayers(const vector<string>& names, const vector<int>& scores) {
    int n = names.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;  // sort indexes so names and scores stay together
    sort(order.begin(), order.end(), [&](int a, int b) {
        if (scores[a] != scores[b]) return scores[a] > scores[b];  // higher score first
        return names[a] < names[b];                                // ties: alphabetical
    });
    vector<string> ranked;
    for (int i : order) ranked.push_back(names[i]);
    return ranked;
}
