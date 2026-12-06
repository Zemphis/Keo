int fewestHops(const vector<int>& spring) {
    int n = spring.size();
    int hops = 0;
    long long end = 0, far = 0;  // stones up to `end` are reachable with `hops` hops
    for (int i = 0; i < n - 1; i++) {
        far = max(far, (long long)i + spring[i]);
        if (i == end) {         // every stone of this level has been looked at
            if (far <= i) return -1;
            hops++;
            end = far;
            if (end >= n - 1) break;
        }
    }
    return hops;
}
