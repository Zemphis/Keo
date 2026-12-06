// Can the crates be loaded, in order, into at most `trucks` trucks with load <= cap and <= maxCrates crates each?
bool fits(const vector<int>& weights, int trucks, int maxCrates, long long cap) {
    int used = 1, crates = 0;
    long long load = 0;
    for (int w : weights) {
        if (w > cap) return false;
        if (load + w > cap || crates == maxCrates) {  // this truck is full: start the next one
            used++;
            load = 0;
            crates = 0;
        }
        load += w;
        crates++;
    }
    return used <= trucks;
}

long long minHeaviestTruck(const vector<int>& weights, int trucks, int maxCrates) {
    long long lo = 0, hi = 0;
    for (int w : weights) hi += w;  // one truck taking everything never needs more (given the crate rule is satisfiable)
    while (lo < hi) {
        long long mid = lo + (hi - lo) / 2;
        if (fits(weights, trucks, maxCrates, mid)) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}
