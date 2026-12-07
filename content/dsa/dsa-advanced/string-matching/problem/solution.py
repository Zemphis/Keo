def distinct_fragments(signal: str, k: int) -> int:
    n = len(signal)
    if k > n:
        return 0
    # Two independent polynomial hashes; a collision would need both to collide at once.
    m1, m2, b1, b2 = 1_000_000_007, 998_244_353, 131, 137
    p1 = pow(b1, k - 1, m1)  # B^(k-1) for each modulus
    p2 = pow(b2, k - 1, m2)
    codes = [ord(c) for c in signal]
    h1 = h2 = 0
    for c in codes[:k]:
        h1 = (h1 * b1 + c) % m1
        h2 = (h2 * b2 + c) % m2
    seen = {(h1, h2)}
    for i in range(n - k):
        out, new = codes[i], codes[i + k]
        h1 = ((h1 - out * p1) * b1 + new) % m1  # Python's % is never negative
        h2 = ((h2 - out * p2) * b2 + new) % m2
        seen.add((h1, h2))
    return len(seen)
