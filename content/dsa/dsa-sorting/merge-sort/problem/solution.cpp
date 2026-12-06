// Sorts a[lo..hi) and returns the number of pairs i < j in that range with a[i] - a[j] > d.
long long sortAndCount(vector<long long>& a, vector<long long>& tmp, int lo, int hi, long long d) {
    if (hi - lo <= 1) return 0;
    int mid = lo + (hi - lo) / 2;
    long long count = sortAndCount(a, tmp, lo, mid, d) + sortAndCount(a, tmp, mid, hi, d);

    // Cross pairs: x in the left half (earlier day), y in the right half, x > y + d.
    int i = lo;
    for (int j = mid; j < hi; j++) {
        while (i < mid && a[i] <= a[j] + d) i++;  // a[i..mid) are all > a[j] + d
        count += mid - i;
    }

    // Standard merge.
    int p = lo, q = mid, k = lo;
    while (p < mid && q < hi) tmp[k++] = (a[p] <= a[q]) ? a[p++] : a[q++];
    while (p < mid) tmp[k++] = a[p++];
    while (q < hi) tmp[k++] = a[q++];
    for (int t = lo; t < hi; t++) a[t] = tmp[t];
    return count;
}

long long countDrops(const vector<int>& prices, int d) {
    vector<long long> a(prices.begin(), prices.end()), tmp(prices.size());
    return sortAndCount(a, tmp, 0, (int)a.size(), d);
}
