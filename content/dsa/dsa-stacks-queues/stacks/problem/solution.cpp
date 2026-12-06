long long finalLoad(const vector<string>& commands) {
    vector<long long> done, undone;  // loads in effect; loads that can be redone
    long long total = 0;
    for (const string& cmd : commands) {
        if (cmd == "undo") {
            if (done.empty()) continue;
            total -= done.back();
            undone.push_back(done.back());
            done.pop_back();
        } else if (cmd == "redo") {
            if (undone.empty()) continue;
            total += undone.back();
            done.push_back(undone.back());
            undone.pop_back();
        } else {  // "load X"
            long long x = stoll(cmd.substr(5));
            done.push_back(x);
            total += x;
            undone.clear();  // a new action ends the redo history
        }
    }
    return total;
}
