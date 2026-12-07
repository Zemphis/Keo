def first_echo(words: list[str]) -> int:
    earlier = set()  # every message seen before index i
    for i, word in enumerate(words):
        if word[::-1] in earlier:
            return i
        # Add after the lookup so a palindrome can't match itself.
        earlier.add(word)
    return -1
