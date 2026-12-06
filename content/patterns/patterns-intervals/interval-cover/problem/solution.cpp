int fewestClips(vector<vector<int>> clips, int matchLength) {
    sort(clips.begin(), clips.end());  // by start time
    long long covered = 0;             // [0, covered] is already covered
    int chosen = 0, i = 0, n = clips.size();
    while (covered < matchLength) {
        long long farthest = covered;
        while (i < n && clips[i][0] <= covered) {  // every clip that connects to the covered part
            farthest = max(farthest, (long long)clips[i][1]);
            i++;
        }
        if (farthest == covered) return -1;  // nothing extends the cover: there is a gap
        covered = farthest;
        chosen++;
    }
    return chosen;
}
