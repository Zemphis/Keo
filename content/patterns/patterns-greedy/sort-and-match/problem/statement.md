A repair crew must loosen rusted bolts. Bolt `i` needs a wrench rated at least `torque[i]`, and the crew has wrenches rated
`wrenches[j]`. Each wrench snaps after one use, so it can loosen at most one bolt, and each bolt needs only one wrench.

Return the largest number of bolts the crew can loosen.

**Constraints**

- `0 <= torque.length, wrenches.length <= 10^5`
- `1 <= torque[i], wrenches[j] <= 10^9`

**Example 1**

Input: torque = [3, 1, 4], wrenches = [2, 5, 1]
Output: 2

The wrench rated 1 loosens the bolt needing 1, and the wrench rated 5 loosens one of the others. The wrench rated 2 is too
weak for the rest.

**Example 2**

Input: torque = [10, 10], wrenches = [9, 9, 9]
Output: 0

**Example 3**

Input: torque = [2, 2], wrenches = [2, 2, 2]
Output: 2
