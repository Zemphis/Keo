A coding contest publishes its leaderboard. Player `i` has name `names[i]`, final score `scores[i]` and age `ages[i]`.
The ranking rules are:

1. Higher score ranks first.
2. On equal scores, the **younger** player ranks first.
3. On equal scores and ages, names are ordered alphabetically (standard string comparison).

Return the players' names in ranking order. Names may repeat; repeated names with equal scores and ages simply appear
next to each other.

**Constraints**

- `1 <= names.length <= 10^5`, and `names`, `scores` and `ages` have the same length
- names are 1 to 10 lowercase letters
- `0 <= scores[i] <= 10^9`, `1 <= ages[i] <= 120`

**Example 1**

Input: names = ["kai", "ana", "lee"], scores = [80, 95, 80], ages = [30, 25, 22]
Output: ["ana", "lee", "kai"]

ana has the top score. kai and lee tie on 80, and lee is younger.

**Example 2**

Input: names = ["zoe", "amy", "bob"], scores = [70, 70, 70], ages = [40, 40, 41]
Output: ["amy", "zoe", "bob"]

All scores tie. amy and zoe are both 40, so they are ordered by name; bob is older.

**Example 3**

Input: names = ["solo"], scores = [10], ages = [20]
Output: ["solo"]
