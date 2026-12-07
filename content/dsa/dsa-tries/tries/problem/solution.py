def prefix_counts(words: list[str], queries: list[str]) -> list[int]:
    # Trie as nested dicts. Each node stores how many words pass through it under the key "#".
    root: dict = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {"#": 0})
            node["#"] += 1
    result = []
    for q in queries:
        node = root
        for ch in q:
            node = node.get(ch)
            if node is None:
                break
        result.append(0 if node is None else node["#"] if q else len(words))
    return result
