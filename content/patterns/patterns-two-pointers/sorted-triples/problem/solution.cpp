// Number of index triples i < j < k (of the sorted array) with a[i] + a[j] + a[k] <= x.
long long countAtMost(const vector<long long>& a, long long x) {
    long long count = 0;
    int n = a.size();
    for (int i = 0; i < n; i++) {
        int l = i + 1, r = n - 1;
        while (l < r) {
            if (a[i] + a[l] + a[r] <= x) {
                count += r - l;  // a[l] pairs with every index l+1..r
                l++;
            } else {
                r--;
            }
        }
    }
    return count;
}

long long countTrios(vector<int> prices, int lo, int hi) {
    vector<long long> a(prices.begin(), prices.end());
    sort(a.begin(), a.end());  // only values matter, so sorting is safe
    return countAtMost(a, hi) - countAtMost(a, (long long)lo - 1);
}
