A cashier has a drawer of coins, `coins[i]` being the value of coin `i` (several coins may have the same value). A
customer must receive exactly `amount`, and each coin in the drawer can be handed over at most once.

Return every **different** way to pay, where two ways are the same if they use the same multiset of coin values. Write
each way as a list of values in non-decreasing order, and list the ways in lexicographic order. Return an empty list if
it can't be done.

**Constraints**

- `1 <= coins.length <= 20`
- `1 <= coins[i] <= 50`
- `1 <= amount <= 100`

**Example 1**

Input: coins = [5, 1, 2, 2, 3], amount = 5
Output: [[1, 2, 2], [2, 3], [5]]

**Example 2**

Input: coins = [4, 4, 4], amount = 8
Output: [[4, 4]]

Any two of the three 4s give the same way to pay.

**Example 3**

Input: coins = [7], amount = 3
Output: []
