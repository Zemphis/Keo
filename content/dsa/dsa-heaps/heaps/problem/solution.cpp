vector<long long> podiumTotals(const vector<int>& scores, int k) {
    priority_queue<int, vector<int>, greater<int>> top;  // min-heap holding the current top k
    long long sum = 0;
    vector<long long> result;
    result.reserve(scores.size());
    for (int s : scores) {
        top.push(s);
        sum += s;
        if ((int)top.size() > k) {  // evict the smallest of the k + 1
            sum -= top.top();
            top.pop();
        }
        result.push_back(sum);
    }
    return result;
}
