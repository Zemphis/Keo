string encodeRuns(const string& s) {
    string label;
    int n = s.size();
    int i = 0;
    while (i < n) {
        int j = i;
        while (j < n && s[j] == s[i]) j++;  // s[i..j) is one run
        label += s[i];
        label += to_string(j - i);
        i = j;                               // next run starts where this one ended
    }
    return label;
}
