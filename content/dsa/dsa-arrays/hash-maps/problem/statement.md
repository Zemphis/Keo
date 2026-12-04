A chat moderator calls a message an **echo** if it is exactly the reverse of some message sent **earlier** in the
conversation. For example, `"pots"` echoes an earlier `"stop"`, and `"noon"` echoes an earlier `"noon"`. A message
can't echo itself.

Given the messages in the order they were sent, return the index of the first message that is an echo, or `-1` if
there is none. Comparison is case-sensitive.

**Constraints**

- `0 <= words.size() <= 100000`
- `1 <= words[i].size() <= 20`
- `words[i]` contains only English letters.

**Example 1**

Input: `words = ["stop", "go", "pots", "og"]`

Output: `2`

`"pots"` reversed is `"stop"`, which was sent at index 0. (`"og"` would also be an echo, but index 2 comes first.)

**Example 2**

Input: `words = ["level", "noon", "level"]`

Output: `2`

`"level"` reads the same reversed, but at index 0 nothing came before it. At index 2 the earlier `"level"` matches.

**Example 3**

Input: `words = ["abc", "def"]`

Output: `-1`
