vector<vector<string>> letterFamilies(const vector<string>& words) {
    unordered_map<int, int> familyOf;  // letter mask -> index in families
    vector<vector<string>> families;
    for (const string& w : words) {
        int mask = 0;
        for (char c : w) mask |= 1 << (c - 'a');  // which letters appear
        auto it = familyOf.find(mask);
        int idx;
        if (it == familyOf.end()) {  // first word of a new family
            idx = families.size();
            familyOf[mask] = idx;
            families.push_back({});
        } else {
            idx = it->second;
        }
        families[idx].push_back(w);
    }
    return families;
}
