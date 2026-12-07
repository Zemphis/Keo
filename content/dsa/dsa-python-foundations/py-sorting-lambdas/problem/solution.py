def rank_runners(names: list[str], times: list[int], penalties: list[int]) -> list[str]:
    order = sorted(
        range(len(names)),
        key=lambda i: (times[i] + 20 * penalties[i], penalties[i], names[i]),
    )
    return [names[i] for i in order]
