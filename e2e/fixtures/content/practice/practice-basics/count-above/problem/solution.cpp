int countAbove(const vector<int>& values, int limit) {
    int n = 0;
    for (int v : values)
        if (v > limit) ++n;
    return n;
}
