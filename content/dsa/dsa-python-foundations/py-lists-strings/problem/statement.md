A label printer saves ink by squeezing repeated letters. Each **run** of the same letter, repeated two or more times in
a row, is printed as the letter followed by how many times it repeats. A letter that appears once in a row is printed
as it is.

For example `"aaabcc"` is printed as `"a3bc2"`: three a's, one b, two c's.

Given the text `s`, return the squeezed label.

**Constraints**

- `0 <= len(s) <= 10^5`
- `s` contains only lowercase English letters.

**Example 1**

Input: s = "aaabcc"
Output: "a3bc2"

**Example 2**

Input: s = "abc"
Output: "abc"

No letter repeats, so nothing is squeezed.

**Example 3**

Input: s = ""
Output: ""
