void pay(const vector<int>& coins, int start, int remaining, vector<int>& cur, vector<vector<int>>& out) {
    if (remaining == 0) {
        out.push_back(cur);
        return;
    }
    for (int i = start; i < (int)coins.size(); i++) {
        if (i > start && coins[i] == coins[i - 1]) continue;  // this value was already tried at this depth
        if (coins[i] > remaining) break;                      // sorted: every later coin is too big too
        cur.push_back(coins[i]);
        pay(coins, i + 1, remaining - coins[i], cur, out);    // each coin at most once
        cur.pop_back();
    }
}

vector<vector<int>> exactChange(vector<int> coins, int amount) {
    sort(coins.begin(), coins.end());
    vector<vector<int>> out;
    vector<int> cur;
    pay(coins, 0, amount, cur, out);
    return out;
}
