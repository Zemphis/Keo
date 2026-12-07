def squeeze_runs(s: str) -> str:
    pieces = []
    start = 0
    for i in range(1, len(s) + 1):
        if i == len(s) or s[i] != s[start]:
            pieces.append(s[start])
            if i - start > 1:
                pieces.append(str(i - start))
            start = i
    return "".join(pieces)
