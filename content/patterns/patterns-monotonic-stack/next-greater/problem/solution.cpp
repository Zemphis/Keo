vector<int> nextShorter(const vector<int>& heights) {
    int n = heights.size();
    vector<int> answer(n, -1);
    vector<int> waiting;  // indices still looking for a shorter building; heights increase upward
    for (int i = 0; i < n; i++) {
        while (!waiting.empty() && heights[waiting.back()] > heights[i]) {
            answer[waiting.back()] = heights[i];  // building i is the first strictly shorter one
            waiting.pop_back();
        }
        waiting.push_back(i);
    }
    return answer;
}
