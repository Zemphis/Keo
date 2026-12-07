def inside_badge(scans: list[int]) -> int:
    x = 0
    for badge in scans:
        x ^= badge  # badges seen an even number of times cancel out
    return x
