vector<string> rankPlayers(const vector<string>& names, const vector<int>& scores, const vector<int>& ages) {
    int n = names.size();
    vector<int> idx(n);
    iota(idx.begin(), idx.end(), 0);
    sort(idx.begin(), idx.end(), [&](int i, int j) {
        if (scores[i] != scores[j]) return scores[i] > scores[j];  // higher score first
        if (ages[i] != ages[j]) return ages[i] < ages[j];          // then younger first
        return names[i] < names[j];                                // then alphabetical
    });
    vector<string> result;
    result.reserve(n);
    for (int i : idx) result.push_back(names[i]);
    return result;
}
