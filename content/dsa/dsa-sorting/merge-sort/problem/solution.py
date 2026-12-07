def count_drops(prices: list[int], d: int) -> int:
    # Returns (sorted copy of a, number of pairs i < j in a with a[i] - a[j] > d).
    def sort_and_count(a: list[int]) -> tuple[list[int], int]:
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, c1 = sort_and_count(a[:mid])
        right, c2 = sort_and_count(a[mid:])
        count = c1 + c2
        # Cross pairs: x in the left half (earlier day), y in the right half, x > y + d.
        i = 0
        for y in right:
            while i < len(left) and left[i] <= y + d:
                i += 1
            count += len(left) - i  # left[i:] are all > y + d
        # Standard merge.
        merged = []
        p = q = 0
        while p < len(left) and q < len(right):
            if left[p] <= right[q]:
                merged.append(left[p])
                p += 1
            else:
                merged.append(right[q])
                q += 1
        merged.extend(left[p:])
        merged.extend(right[q:])
        return merged, count

    return sort_and_count(list(prices))[1]
