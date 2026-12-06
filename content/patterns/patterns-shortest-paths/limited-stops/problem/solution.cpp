long long cheapestTrip(int n, const vector<vector<int>>& flights, int from, int to, int maxStops) {
    const long long INF = LLONG_MAX / 4;
    vector<long long> price(n, INF);  // cheapest price using at most r flights after round r
    price[from] = 0;
    for (int round = 0; round <= maxStops; round++) {  // maxStops + 1 flights at most
        vector<long long> next = price;               // extend only last round's trips by one flight
        for (const auto& f : flights) {
            int a = f[0], b = f[1];
            if (price[a] < INF && price[a] + f[2] < next[b]) next[b] = price[a] + f[2];
        }
        price.swap(next);
    }
    return price[to] >= INF ? -1 : price[to];
}
