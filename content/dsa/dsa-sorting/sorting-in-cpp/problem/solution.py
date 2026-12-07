def rank_players(names: list[str], scores: list[int], ages: list[int]) -> list[str]:
    # Higher score first (negated), then younger first, then alphabetical.
    order = sorted(range(len(names)), key=lambda i: (-scores[i], ages[i], names[i]))
    return [names[i] for i in order]
