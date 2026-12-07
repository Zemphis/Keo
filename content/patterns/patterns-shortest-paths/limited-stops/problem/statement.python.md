An airline has `n` airports, numbered `0` to `n - 1`. Each entry `flights[i] = [a, b, price]` is a one-way flight from
`a` to `b`. A traveller wants to go from `from_` to `to`, changing planes at most `max_stops` times (each intermediate airport
is one stop; at most `max_stops + 1` flights in total).

Return the cheapest total price of such a trip, or `-1` if no trip respects the limit. If `from_ == to`, the trip is free.

**Constraints**

- `1 <= n <= 1000`
- `0 <= flights.length <= 10^4`, `0 <= a, b < n`, `0 <= price <= 10^6`
- `0 <= from_, to < n`, `0 <= max_stops < n`

**Example 1**

Input: n = 4, flights = [[0, 1, 100], [1, 2, 100], [2, 3, 100], [0, 3, 500], [0, 2, 300]], from_ = 0, to = 3, max_stops = 1
Output: 400

0 → 2 → 3 has one stop. The cheaper 0 → 1 → 2 → 3 (300) needs two.

**Example 2**

Input: the same flights, from_ = 0, to = 3, max_stops = 2
Output: 300

**Example 3**

Input: n = 3, flights = [[0, 1, 10]], from_ = 0, to = 2, max_stops = 5
Output: -1
