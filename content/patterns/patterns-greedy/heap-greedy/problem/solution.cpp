int maxWorkshops(const vector<int>& hours, const vector<int>& closes) {
    int n = hours.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;
    sort(order.begin(), order.end(), [&](int a, int b) { return closes[a] < closes[b]; });
    priority_queue<int> attended;  // hours of the workshops kept so far, longest on top
    long long now = 0;
    for (int i : order) {
        now += hours[i];
        attended.push(hours[i]);
        if (now > closes[i]) {  // past this room's closing time: give up the longest workshop
            now -= attended.top();
            attended.pop();
        }
    }
    return attended.size();
}
