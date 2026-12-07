def count_packs(calories: list[int], lo: int, hi: int) -> int:
    n = len(calories)

    # Counts subsets of calories[i:] that, added to `total`, land in [lo, hi] (non-empty overall).
    def count_from(i: int, total: int, non_empty: bool) -> int:
        if i == n:
            return 1 if non_empty and lo <= total <= hi else 0
        return count_from(i + 1, total, non_empty) + count_from(i + 1, total + calories[i], True)  # skip / take i

    return count_from(0, 0, False)
