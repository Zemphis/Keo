def count_above(values: list[int], limit: int) -> int:
    return sum(1 for v in values if v > limit)
