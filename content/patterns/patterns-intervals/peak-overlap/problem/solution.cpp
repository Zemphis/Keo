long long peakChairs(const vector<vector<int>>& meetings) {
    vector<pair<long long, long long>> events;  // {time, change in chairs}
    events.reserve(2 * meetings.size());
    for (const auto& m : meetings) {
        events.push_back({m[0], m[2]});   // chairs taken
        events.push_back({m[1], -m[2]});  // chairs freed
    }
    sort(events.begin(), events.end());  // equal times: negative (end) before positive (start)
    long long inUse = 0, peak = 0;
    for (const auto& [t, change] : events) {
        inUse += change;
        peak = max(peak, inUse);
    }
    return peak;
}
