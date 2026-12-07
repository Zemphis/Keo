def count_at_most(a: list[int], x: int) -> int:
    # Number of index triples i < j < k (of the sorted list) with a[i] + a[j] + a[k] <= x.
    count = 0
    n = len(a)
    for i in range(n):
        rest = x - a[i]
        l, r = i + 1, n - 1
        while l < r:
            if a[l] + a[r] <= rest:
                count += r - l  # a[l] pairs with every index l+1..r
                l += 1
            else:
                r -= 1
    return count


def count_trios(prices: list[int], lo: int, hi: int) -> int:
    a = sorted(prices)  # only values matter, so sorting is safe
    return count_at_most(a, hi) - count_at_most(a, lo - 1)
