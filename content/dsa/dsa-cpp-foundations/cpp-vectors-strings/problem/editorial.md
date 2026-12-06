## Intuition

The label is built run by run. From the start of a run, step forward until the letter changes; the distance travelled is the
run's length. Then write the letter and the length, and start the next run where this one ended.

## Algorithm

1. `i = 0`. While `i < n`:
   - set `j = i` and advance `j` while `j < n` and `s[j] == s[i]`;
   - append `s[i]` and `to_string(j - i)` to the label;
   - set `i = j`.
2. Return the label.

## Why it's correct

Each iteration consumes exactly one maximal run: `j` stops at the first different letter (or the end), so `s[i..j)` are all equal
and `s[j]` differs. Setting `i = j` means runs are processed in order, none skipped or repeated. The `j < n` check comes first,
so `s[j]` is never read past the end.

## Complexity

- Time: $O(n)$: each character is passed over once by `j`, and appending is amortised constant time.
- Space: $O(n)$ for the label.

## Common mistakes

Writing the count as a single character (`'0' + count`), which breaks for runs of 10 or more; use `to_string`. Forgetting the
last run when using a loop that only writes when the letter changes. Building the label with `label = label + ...`, which is
quadratic.

```cpp
string encodeRuns(const string& s) {
    string label;
    int n = s.size();
    int i = 0;
    while (i < n) {
        int j = i;
        while (j < n && s[j] == s[i]) j++;
        label += s[i];
        label += to_string(j - i);
        i = j;
    }
    return label;
}
```
