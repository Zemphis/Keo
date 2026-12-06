A gift shop sells flat rectangular boxes; box `i` measures `boxes[i] = [a, b]`. A box fits inside another if, after turning
it by 90 degrees if needed, **both** of its sides are strictly shorter than the corresponding sides of the other box. A
customer wants to nest as many boxes as possible, one inside the next, like a set of nesting dolls.

Return the largest number of boxes in such a nested chain.

**Constraints**

- `1 <= boxes.length <= 10^5`
- `1 <= a, b <= 10^9`

**Example 1**

Input: boxes = [[3, 4], [5, 2], [6, 7], [4, 6]]
Output: 3

[3, 4] fits in [4, 6], which fits in [6, 7]. The box [5, 2], turned to [2, 5], could replace [3, 4] at the start of that
chain, but [3, 4] and [2, 5] can't nest in each other, so no chain of four exists.

**Example 2**

Input: boxes = [[2, 2], [2, 2]]
Output: 1

Equal boxes don't fit inside each other.

**Example 3**

Input: boxes = [[1, 9], [2, 3], [8, 1]]
Output: 1
