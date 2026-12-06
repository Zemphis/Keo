void cleanReadings(vector<int>& readings, int lo, int hi) {
    int write = 0;  // readings[0..write) is the cleaned log so far
    for (int read = 0; read < (int)readings.size(); read++) {
        int v = readings[read];
        if (v < lo || v > hi) continue;                      // glitch
        if (write > 0 && v == readings[write - 1]) continue;  // no change
        readings[write++] = v;
    }
    readings.resize(write);
}
