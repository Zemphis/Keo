def count_odd_pairs(codes: list[int]) -> int:
    odd = sum(1 for c in codes if c.bit_count() % 2)
    # popcount(a ^ b) is odd exactly when a and b have popcounts of different parity.
    return odd * (len(codes) - odd)
