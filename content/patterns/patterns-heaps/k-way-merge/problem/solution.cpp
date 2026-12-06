int kthAcrossShards(const vector<vector<int>>& shards, int k) {
    using T = tuple<int, int, int>;  // (value, shard, index)
    priority_queue<T, vector<T>, greater<T>> heads;
    for (int s = 0; s < (int)shards.size(); s++)
        if (!shards[s].empty()) heads.push({shards[s][0], s, 0});

    int value = 0;
    for (int popped = 0; popped < k; popped++) {
        auto [v, s, i] = heads.top();
        heads.pop();
        value = v;
        if (i + 1 < (int)shards[s].size()) heads.push({shards[s][i + 1], s, i + 1});  // refill from the same shard
    }
    return value;
}
