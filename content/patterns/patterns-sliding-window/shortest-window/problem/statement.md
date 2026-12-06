A long market street has stalls numbered `0` to `n - 1` from one end. Stall `i` sells only fruit of type `type[i]`
and has `stock[i]` units of it. Fruit types are numbered `0` to `m - 1`, and your shopping list says you need at
least `need[t]` units of type `t`.

You want to walk past as few stalls as possible: choose a stretch of **consecutive** stalls `l` to `r` whose combined
stock covers the whole list, that is, for every type `t` the stalls in the stretch selling type `t` hold at least
`need[t]` units in total. Stalls of types you don't need still count toward the stretch's length.

Return the length `r - l + 1` of the shortest such stretch, or `-1` if no stretch covers the list.

**Constraints**

- `1 <= n <= 10^5`, `type.length == stock.length == n`
- `1 <= m <= 10^5`, `need.length == m`, `0 <= type[i] < m`
- `1 <= stock[i] <= 10^4`
- `0 <= need[t] <= 10^9`, and at least one `need[t]` is positive

**Example 1**

Input: type = [0, 1, 0, 2, 1, 0], stock = [2, 1, 1, 4, 3, 2], need = [3, 3, 0]
Output: 4

Stalls 2 to 5 hold 1 + 2 = 3 units of type 0 and 3 units of type 1. No stretch of 3 or fewer stalls has enough of
both.

**Example 2**

Input: type = [1, 0, 1], stock = [5, 1, 5], need = [0, 6]
Output: 3

You need 6 units of type 1, but each type-1 stall has only 5, so the stretch must include both, and the type-0 stall
between them.

**Example 3**

Input: type = [0, 0, 1], stock = [1, 1, 1], need = [3, 1]
Output: -1

The whole street has only 2 units of type 0.
