int insideBadge(const vector<int>& scans) {
    int x = 0;
    for (int id : scans) x ^= id;  // badges seen an even number of times cancel out
    return x;
}
