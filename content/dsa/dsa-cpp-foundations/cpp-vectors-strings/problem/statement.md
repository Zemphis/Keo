A warehouse prints compact labels for strips of coloured tiles. Each colour is one lowercase letter, and the label replaces
every **run** of identical letters with the letter followed by the run's length.

For example, `"aaabcc"` has runs `aaa`, `b` and `cc`, so its label is `"a3b1c2"`. Every run gets a count, even a run of one.

Given the strip `s`, return its label. An empty strip has an empty label.

**Constraints**

- `0 <= s.length <= 10^5`
- `s` contains lowercase letters only.

**Example 1**

Input: s = "aaabcc"
Output: "a3b1c2"

**Example 2**

Input: s = "zzzzzzzzzzzz"
Output: "z12"

Counts can have more than one digit.

**Example 3**

Input: s = ""
Output: ""
