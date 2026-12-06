struct WindowMedian {
    priority_queue<int> low;                             // lower half (max-heap)
    priority_queue<int, vector<int>, greater<int>> high;  // upper half (min-heap)
    unordered_map<int, int> pending;                     // values waiting to be removed
    int lowSize = 0, highSize = 0;                       // live (logical) sizes

    template <class Heap>
    void prune(Heap& h) {  // pop pending values sitting on top
        while (!h.empty()) {
            auto it = pending.find(h.top());
            if (it == pending.end()) break;
            if (--it->second == 0) pending.erase(it);
            h.pop();
        }
    }

    void rebalance() {  // keep lowSize == highSize or lowSize == highSize + 1
        if (lowSize > highSize + 1) {
            high.push(low.top());
            low.pop();
            lowSize--;
            highSize++;
            prune(low);
        } else if (lowSize < highSize) {
            low.push(high.top());
            high.pop();
            highSize--;
            lowSize++;
            prune(high);
        }
    }

    void insert(int x) {
        if (low.empty() || x <= low.top()) {
            low.push(x);
            lowSize++;
        } else {
            high.push(x);
            highSize++;
        }
        rebalance();
    }

    void erase(int x) {
        pending[x]++;
        if (x <= low.top()) {  // x lives in the lower half
            lowSize--;
            if (x == low.top()) prune(low);
        } else {
            highSize--;
            if (!high.empty() && x == high.top()) prune(high);
        }
        rebalance();
    }

    double median(int k) const {
        if (k % 2) return low.top();
        return ((double)low.top() + high.top()) / 2;  // add as doubles: ints could overflow
    }
};

vector<double> windowMedians(const vector<int>& readings, int k) {
    WindowMedian w;
    vector<double> result;
    for (int i = 0; i < k; i++) w.insert(readings[i]);
    result.push_back(w.median(k));
    for (int i = k; i < (int)readings.size(); i++) {
        w.insert(readings[i]);
        w.erase(readings[i - k]);
        result.push_back(w.median(k));
    }
    return result;
}
