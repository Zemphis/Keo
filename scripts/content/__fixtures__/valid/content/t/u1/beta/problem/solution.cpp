vector<int> runningMax(vector<int>& nums) {
    vector<int> out;
    for (int x : nums) out.push_back(out.empty() ? x : max(out.back(), x));
    return out;
}
