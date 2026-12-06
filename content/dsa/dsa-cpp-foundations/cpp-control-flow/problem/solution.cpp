int digitSum(int x) {
    int sum = 0;
    while (x > 0) {
        sum += x % 10;  // last digit
        x /= 10;        // drop it
    }
    return sum;
}

int countLucky(const vector<int>& tickets, int k) {
    int lucky = 0;
    for (int t : tickets)
        if (digitSum(t) % k == 0) lucky++;
    return lucky;
}
