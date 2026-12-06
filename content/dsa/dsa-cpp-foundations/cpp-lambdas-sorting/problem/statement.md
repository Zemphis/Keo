A quiz night shows a leaderboard. Player `i` is called `names[i]` and scored `scores[i]` points. Return the names in leaderboard
order: **higher scores first**, and players with equal scores in **alphabetical** order.

All names are distinct.

**Constraints**

- `1 <= names.length == scores.length <= 10^5`
- `names[i]` has 1 to 20 lowercase letters
- `0 <= scores[i] <= 10^6`

**Example 1**

Input: names = ["mia", "ravi", "zoe", "ana"], scores = [70, 95, 70, 88]
Output: ["ravi", "ana", "mia", "zoe"]

mia and zoe both have 70, so mia comes first alphabetically.

**Example 2**

Input: names = ["tom", "sam"], scores = [50, 50]
Output: ["sam", "tom"]

**Example 3**

Input: names = ["solo"], scores = [0]
Output: ["solo"]
