int firstEcho(const vector<string>& words) {
    unordered_set<string> earlier;  // every message seen before index i
    for (size_t i = 0; i < words.size(); ++i) {
        string reversed(words[i].rbegin(), words[i].rend());
        if (earlier.count(reversed)) return (int)i;
        // Insert after the lookup so a palindrome can't match itself.
        earlier.insert(words[i]);
    }
    return -1;
}
