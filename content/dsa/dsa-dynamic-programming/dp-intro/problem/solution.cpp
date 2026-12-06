int countClimbs(int n, const vector<int>& steps, const vector<int>& broken) {
    const long long MOD = 1000000007;
    vector<bool> rotten(n + 1, false);
    for (int b : broken) rotten[b] = true;

    vector<long long> ways(n + 1, 0);  // ways[i] = sequences of moves ending on stair i
    ways[0] = 1;
    for (int i = 1; i <= n; i++) {
        if (rotten[i]) continue;  // can't stand here: stays 0
        for (int s : steps)
            if (i - s >= 0) ways[i] = (ways[i] + ways[i - s]) % MOD;
    }
    return (int)ways[n];
}
