long long freshPairs(const vector<string>& names) {
    int n = names.size();
    vector<int> mask(n, 0);  // bit c set when letter 'a' + c appears in the name
    for (int i = 0; i < n; i++)
        for (char c : names[i]) mask[i] |= 1 << (c - 'a');
    long long count = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if ((mask[i] & mask[j]) == 0) count++;  // no letter in common
    return count;
}
