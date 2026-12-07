def fresh_pairs(names: list[str]) -> int:
    masks = []  # bit c is set when letter 'a' + c appears in the name
    for name in names:
        mask = 0
        for ch in name:
            mask |= 1 << (ord(ch) - ord("a"))
        masks.append(mask)
    count = 0
    for i in range(len(masks)):
        mi = masks[i]
        for j in range(i + 1, len(masks)):
            if mi & masks[j] == 0:  # no letter in common
                count += 1
    return count
