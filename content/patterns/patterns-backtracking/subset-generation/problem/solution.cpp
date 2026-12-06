// Counts non-empty subsets of calories[i..] that, added to `sum`, land in [lo, hi].
int countFrom(const vector<int>& calories, int i, int sum, bool nonEmpty, int lo, int hi) {
    if (i == (int)calories.size()) return (nonEmpty && lo <= sum && sum <= hi) ? 1 : 0;
    return countFrom(calories, i + 1, sum, nonEmpty, lo, hi)                    // skip snack i
           + countFrom(calories, i + 1, sum + calories[i], true, lo, hi);       // take snack i
}

int countPacks(const vector<int>& calories, int lo, int hi) {
    return countFrom(calories, 0, 0, false, lo, hi);
}
