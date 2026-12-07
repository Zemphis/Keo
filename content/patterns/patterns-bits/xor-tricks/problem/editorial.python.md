## Intuition

A badge scanned twice contributes `id ^ id = 0` to an XOR, no matter where the two scans are in the list. A badge scanned an
even number of times cancels completely; one scanned an odd number of times leaves a single copy. So the XOR of the whole log
is the badge still inside.

## Algorithm

Start with `x = 0` and XOR every scan into it. Return `x`.

## Why it's correct

XOR is commutative and associative, so the log's XOR equals the XOR, over each badge, of that badge repeated as many times as
it was scanned. A badge repeated an even number of times gives 0; the one repeated an odd number of times gives itself.
XOR-ing those results gives that badge, since `x ^ 0 = x`.

## Complexity

- Time: $O(n)$.
- Space: $O(1)$.

## Common mistakes

Counting with a hash map works but uses $O(n)$ space, which the problem rules out. Sorting and scanning costs
$O(n \log n)$ and modifies (or copies) the input. Assuming every other badge appears **exactly** twice: the XOR works for any
even count.

```python
def inside_badge(scans: list[int]) -> int:
    x = 0
    for badge in scans:
        x ^= badge  # badges seen an even number of times cancel out
    return x
```
