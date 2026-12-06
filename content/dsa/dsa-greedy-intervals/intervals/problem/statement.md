A shared studio is open from minute `0` to minute `dayLength`. Each booking `bookings[i] = [start, end]` reserves the
studio for minutes `start` up to but not including `end` (so `[9, 10]` and `[10, 11]` don't overlap). Bookings may
overlap each other and are given in no particular order.

A **free slot** is a maximal stretch of the day when the studio is not booked by anyone. A musician needs at least
`minLength` uninterrupted minutes.

Return how many free slots are at least `minLength` minutes long.

**Constraints**

- `0 <= bookings.length <= 10^5`
- `0 <= start < end <= dayLength <= 10^9`
- `1 <= minLength <= 10^9`

**Example 1**

Input: bookings = [[60, 120], [100, 180], [300, 360]], dayLength = 480, minLength = 60
Output: 3

The studio is free during [0, 60), [180, 300) and [360, 480), all at least an hour long.

**Example 2**

Input: bookings = [[0, 30], [30, 60]], dayLength = 60, minLength = 1
Output: 0

The two bookings cover the whole day without a gap.

**Example 3**

Input: bookings = [], dayLength = 100, minLength = 50
Output: 1

The whole day is one free slot.
