int maxRepairs(const vector<int>& torque, const vector<int>& wrenches) {
    vector<int> need = torque, have = wrenches;
    sort(need.begin(), need.end());
    sort(have.begin(), have.end());
    int i = 0, repaired = 0;  // i = loosest bolt not yet repaired
    for (int w : have)        // wrenches from weakest to strongest
        if (i < (int)need.size() && w >= need[i]) {
            repaired++;
            i++;
        }
    return repaired;
}
