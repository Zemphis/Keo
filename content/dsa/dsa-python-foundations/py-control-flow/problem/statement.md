A number is **steady** when its digits never go down when read from left to right. For example `1123` and `589` are
steady, but `4021` is not (the 4 is followed by a 0). Every single-digit number, including `0`, is steady.

Given a list of non-negative integers, return how many of them are steady.

**Constraints**

- `0 <= len(nums) <= 2 * 10^4`
- `0 <= nums[i] <= 10^9`

**Example 1**

Input: nums = [1123, 4021, 7, 589, 990]
Output: 3

1123, 7 and 589 are steady. 4021 drops from 4 to 0, and 990 drops from 9 to 0.

**Example 2**

Input: nums = [0, 10, 11, 100]
Output: 2

0 and 11 are steady; 10 and 100 drop to 0.

**Example 3**

Input: nums = []
Output: 0
