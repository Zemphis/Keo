A wall display shows a rectangular image as a grid of pixel values: `image[r][c]` is the pixel in row `r` and column
`c`. When an installer turns the display, the image must be redrawn so it still looks upright.

The display has been turned `k` quarter turns, and to compensate the image must be rotated **90° clockwise `k`
times**. Return the rotated image as a new grid. A turn swaps the image's width and height, so an image with `R` rows
and `C` columns becomes `C` rows by `R` columns after one turn.

**Constraints**

- `1 <= image.length, image[i].length <= 100`, and all rows have the same length
- `0 <= image[r][c] <= 255`
- `0 <= k <= 10^9`

**Example 1**

Input: image = [[1, 2, 3], [4, 5, 6]], k = 1
Output: [[4, 1], [5, 2], [6, 3]]

The 2 × 3 image becomes 3 × 2: its left column [1, 4], read from the bottom up, becomes the top row [4, 1].

**Example 2**

Input: image = [[1, 2], [3, 4]], k = 2
Output: [[4, 3], [2, 1]]

Two turns are a 180° rotation: the image is upside down and mirrored.

**Example 3**

Input: image = [[7, 8, 9]], k = 3
Output: [[9], [8], [7]]

Three clockwise turns are the same as one counter-clockwise turn.
