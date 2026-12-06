long long minWorstDelay(const vector<int>& durations, const vector<int>& deadlines) {
    int n = durations.size();
    vector<int> order(n);
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int a, int b) { return deadlines[a] < deadlines[b]; });  // earliest deadline first

    long long time = 0, worst = 0;  // total time can reach 1e11
    for (int i : order) {
        time += durations[i];
        worst = max(worst, time - deadlines[i]);
    }
    return worst;
}
