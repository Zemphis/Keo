long long kthClosest(const vector<int>& stations, int depot, int k) {
    vector<long long> dist;
    dist.reserve(stations.size());
    for (int s : stations) {
        long long d = (long long)s - depot;  // can exceed int
        dist.push_back(d < 0 ? -d : d);
    }

    int target = k - 1, lo = 0, hi = (int)dist.size() - 1;
    unsigned long long seed = 88172645463325252ULL;  // xorshift: a small random generator
    while (lo < hi) {
        seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17;
        swap(dist[lo + seed % (hi - lo + 1)], dist[hi]);  // random pivot to the end
        long long pivot = dist[hi];
        int i = lo;                                         // Lomuto partition
        for (int j = lo; j < hi; j++)
            if (dist[j] < pivot) swap(dist[i++], dist[j]);
        swap(dist[i], dist[hi]);
        if (i == target) return dist[i];
        if (target < i) hi = i - 1;
        else lo = i + 1;
    }
    return dist[lo];
}
