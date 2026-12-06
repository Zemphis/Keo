## Intuition

Two words are in the same family exactly when the **set** of letters they use is the same. A 26-bit mask, with bit `c`
set when letter `c` appears, is a perfect key: equal sets give equal masks and different sets give different masks.
Group by the mask with a hash map.

## Algorithm

1. For each word, build its mask: `mask |= 1 << (c - 'a')` for every letter.
2. Look the mask up in a map from mask to family index. If it's new, append an empty family and record its index.
3. Append the word to its family.

## Why it's correct

The mask records presence only, so repeated letters and letter order don't affect it, exactly as the family rule says.
Families are created in order of their first word, and words are appended in input order, which matches the required
output order.

## Complexity

- Time: $O(n \cdot L)$ for $n$ words of length up to $L$ (average $O(1)$ hash operations).
- Space: $O(n \cdot L)$ for the output.

## Common mistakes

Using sorted letters as the key, which groups anagrams instead ("loop" and "polo" yes, but "plop" has two p's and one o, so
its sorted form differs). Iterating over the hash map to produce the output, which gives an unpredictable family order.

```cpp
vector<vector<string>> letterFamilies(const vector<string>& words) {
    unordered_map<int, int> familyOf;
    vector<vector<string>> families;
    for (const string& w : words) {
        int mask = 0;
        for (char c : w) mask |= 1 << (c - 'a');
        auto it = familyOf.find(mask);
        int idx;
        if (it == familyOf.end()) {
            idx = families.size();
            familyOf[mask] = idx;
            families.push_back({});
        } else {
            idx = it->second;
        }
        families[idx].push_back(w);
    }
    return families;
}
```
