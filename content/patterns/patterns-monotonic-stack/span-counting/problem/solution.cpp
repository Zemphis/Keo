vector<int> nextHigherCheckpoint(const vector<int>& elevation) {
    int n = elevation.size();
    vector<int> answer(n, -1);
    vector<int> waiting;  // checkpoints still looking for a higher one; heights non-increasing upward
    for (int k = 0; k < 2 * n; k++) {  // two laps: the second lets late checkpoints see early ones
        int i = k % n;
        while (!waiting.empty() && elevation[waiting.back()] < elevation[i]) {
            answer[waiting.back()] = i;
            waiting.pop_back();
        }
        if (k < n) waiting.push_back(i);  // each checkpoint waits once
    }
    return answer;
}
