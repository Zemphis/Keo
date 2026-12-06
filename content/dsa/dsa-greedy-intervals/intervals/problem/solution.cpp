int countFreeSlots(vector<vector<int>> bookings, int dayLength, int minLength) {
    sort(bookings.begin(), bookings.end());  // by start time
    int count = 0;
    long long busyUntil = 0;  // end of the merged block so far
    for (const auto& b : bookings) {
        if (b[0] > busyUntil && b[0] - busyUntil >= minLength) count++;  // free gap before this booking
        busyUntil = max(busyUntil, (long long)b[1]);
    }
    if (dayLength - busyUntil >= minLength) count++;  // free time at the end of the day
    return count;
}
