bool isVowel(char c) { return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u'; }

int repairCost(const string& typed, const string& intended, int insertCost, int deleteCost, int swapSameKind,
               int swapOtherKind) {
    int n = typed.size(), m = intended.size();
    // dp[i][j] = cheapest way to turn typed[0..i) into intended[0..j)
    vector<vector<int>> dp(n + 1, vector<int>(m + 1));
    for (int i = 0; i <= n; i++) dp[i][0] = i * deleteCost;
    for (int j = 0; j <= m; j++) dp[0][j] = j * insertCost;
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            char x = typed[i - 1], y = intended[j - 1];
            int replace = (x == y) ? 0 : (isVowel(x) == isVowel(y) ? swapSameKind : swapOtherKind);
            dp[i][j] = min({dp[i - 1][j] + deleteCost,         // delete x
                            dp[i][j - 1] + insertCost,         // insert y
                            dp[i - 1][j - 1] + replace});      // keep or replace x with y
        }
    return dp[n][m];
}
