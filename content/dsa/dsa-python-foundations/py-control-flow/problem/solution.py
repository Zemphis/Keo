def is_steady(x: int) -> bool:
    last = x % 10
    while x >= 10:
        x //= 10
        digit = x % 10
        if digit > last:
            return False
        last = digit
    return True


def count_steady(nums: list[int]) -> int:
    return sum(1 for x in nums if is_steady(x))
