// Sum over all subarrays of their maximum (sign = 1) or minimum (sign = -1, by negating values).
long long sumOfMaxima(const vector<long long>& a) {
    int n = a.size();
    vector<int> prevGreater(n), nextGreaterEq(n), st;
    for (int i = 0; i < n; i++) {  // previous strictly greater
        while (!st.empty() && a[st.back()] <= a[i]) st.pop_back();
        prevGreater[i] = st.empty() ? -1 : st.back();
        st.push_back(i);
    }
    st.clear();
    for (int i = n - 1; i >= 0; i--) {  // next greater or equal (ties go to the leftmost copy)
        while (!st.empty() && a[st.back()] < a[i]) st.pop_back();
        nextGreaterEq[i] = st.empty() ? n : st.back();
        st.push_back(i);
    }
    long long total = 0;
    for (int i = 0; i < n; i++) total += a[i] * (i - prevGreater[i]) * (long long)(nextGreaterEq[i] - i);
    return total;
}

long long totalVolatility(const vector<int>& prices) {
    vector<long long> a(prices.begin(), prices.end()), neg(prices.size());
    for (size_t i = 0; i < a.size(); i++) neg[i] = -a[i];
    // sum of minima = -(sum of maxima of the negated prices)
    return sumOfMaxima(a) + sumOfMaxima(neg);
}
