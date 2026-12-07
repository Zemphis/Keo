def letter_families(words: list[str]) -> list[list[str]]:
    families: dict[frozenset, list[str]] = {}  # set of letters -> its words (dicts keep insertion order)
    for w in words:
        families.setdefault(frozenset(w), []).append(w)
    return list(families.values())
