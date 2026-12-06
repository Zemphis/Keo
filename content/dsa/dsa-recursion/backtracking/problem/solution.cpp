void choose(const vector<int>& skill, int start, int remaining, int sum, int target,
            vector<int>& cur, vector<vector<int>>& out) {
    if (remaining == 0) {
        if (sum == target) out.push_back(cur);
        return;
    }
    int n = skill.size();
    // Picking `remaining` non-adjacent runners from position i needs n - i >= 2 * remaining - 1.
    for (int i = start; n - i >= 2 * remaining - 1; i++) {
        if (sum + skill[i] > target) continue;  // skills are non-negative, so this branch can't recover
        cur.push_back(i);
        choose(skill, i + 2, remaining - 1, sum + skill[i], target, cur, out);  // skip the neighbour
        cur.pop_back();
    }
}

vector<vector<int>> pickSquads(const vector<int>& skill, int k, int target) {
    vector<vector<int>> out;
    vector<int> cur;
    choose(skill, 0, k, 0, target, cur, out);
    return out;
}
